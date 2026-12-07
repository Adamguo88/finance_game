import type {Scenario} from '@/domain/model';
import type {simulate} from '@/domain/engine';
import type {Project} from '@/domain/project';
import {formatCents as money} from '../money';

type Rows=ReturnType<typeof simulate>;
export function LongTermComparison({project,views}:{project:Project;views:{scenario:Scenario;rows:Rows}[]}){
 if(views.length<2)return null;
 const horizon=Math.min(...views.map(view=>view.rows.length))-1;
 const months=[0,12,60,120,horizon].filter((month,index,array)=>month<=horizon&&array.indexOf(month)===index);
 const [base,...others]=views;
 return <section className="longTermComparison" aria-label="長期財務比較"><h3>長期走勢與差異</h3><div style={{overflowX:'auto'}}><table><thead><tr><th scope="col">經過月份</th>{views.map(view=><th scope="col" key={view.scenario.id}>{view.scenario.name} · 淨資產</th>)}</tr></thead><tbody>{months.map(month=><tr key={month}><th scope="row">第 {month} 月</th>{views.map(view=><td key={view.scenario.id}>{money(view.rows[month].netWorth)}</td>)}</tr>)}</tbody></table></div><ul>{others.map(view=>{const delta=view.rows[horizon].netWorth-base.rows[horizon].netWorth;const parent=view.scenario.parentId?project.scenarios.find(item=>item.id===view.scenario.parentId):null;return <li key={view.scenario.id}>{view.scenario.name} 相較 {base.scenario.name}，第 {horizon} 月淨資產差 {money(delta)}。{parent?`由 ${parent.name} 第 ${view.scenario.forkMonth} 月分支。`:'獨立起點。'}{view.scenario.baselineSource?`基線來源修訂 ${view.scenario.baselineSource.revision}。`:'未連結基線。'}比較同一經過月份，起點與假設差異需另行核對。</li>;})}</ul></section>;
}
