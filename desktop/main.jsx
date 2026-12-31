import '../app/globals.css';
import {createRoot} from 'react-dom/client';
import GameHints from '../app/components/GameHints';
import Forge from '../app/forge/Forge';
import Moontrail from '../app/components/Moontrail';
import TowerGame from '../app/components/TowerGameV23';
import CoopTower from '../app/components/CoopTowerV23';
import Story from '../app/components/CampaignGameV20';
import Arena from '../app/components/SkirmishGameV18';
import Practice from '../app/practice/page';
import Duel from '../app/components/QuickDuel';
import Saves from '../app/components/BrowserSaves';
import '../app/components/handheld.css';
import '../app/components/folio.css';
import '../app/components/clarity.css';
import '../app/components/field-signs.css';
import '../app/components/tower-focus.css';
import '../app/components/highlands.css';

function Game(){
 const q=new URLSearchParams(location.search);
 if((location.pathname==='/'||location.pathname==='/tower')&&!['classic','pair','party','trail','code'].some(k=>q.has(k)))return <Forge/>;
 switch(location.pathname){
  case '/tower':return q.get('play')==='friends'||q.has('code')?<CoopTower/>:<TowerGame/>;
  case '/story':return <Story/>;
  case '/skirmish':return <Arena/>;
  case '/practice':return <Practice/>;
  case '/fight':return <Duel invite={q.get('room')??''}/>;
  case '/saves':return <Saves/>;
  default:return <Moontrail pairCode={q.get('pair')||undefined} party={q.get('party')||undefined} challenge={q.get('trail')?.toUpperCase()}/>;
 }
}
createRoot(document.getElementById('game')).render(<><Game/><GameHints/></>);
