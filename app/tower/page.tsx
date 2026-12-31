import Forge from '../forge/Forge';
import TowerGame from '../components/TowerGameV23';
import CoopTower from '../components/CoopTowerV23';
export const metadata={title:'Tower · HEX Tactics',description:'Begin with one champion. Recruit allies as you climb nine floors, solo or with up to seven friends.'};
export default async function TowerPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const query=await searchParams;
 if(!query.classic&&!query.code)return <Forge/>;
 return query.play==='friends'||typeof query.code==='string'?<CoopTower/>:<TowerGame/>;
}
