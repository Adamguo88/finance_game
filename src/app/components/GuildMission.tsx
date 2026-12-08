'use client';
import type {Snapshot} from '@/domain/engine';
import {evaluateGoal,type Goal} from '@/domain/goals';
import {formatCents as money} from '../money';
import {goalLabels,goalThreshold} from './GoalProgress';

export function GuildMission({goals,activeGoal,rows,month,onChoose,onManage}:{goals:Goal[];activeGoal?:Goal;rows:readonly Snapshot[];month:number;onChoose:(id:string)=>void;onManage:()=>void}){
 const goal=activeGoal;
 const report=goal?evaluateGoal(goal,rows,month):null;
 const deadlineLabel=goal&&report?(report.deadlineReached===null?'期限超出此人生，未判定':report.deadlineProjected?(report.deadlineReached?'照目前安排，預計達標':'照目前安排，預計未達標'):(report.deadlineReached?'期限已達標':'期限未達標')):'';
 const value=report?.cashRunwayHundredths;
 return <section className="guildMission" aria-label="本局任務">
  <div className="guildMissionArt" aria-hidden="true"/>
  <div className="guildMissionLead"><span className="guildKicker">任務卷軸 · 第 {month} 月</span>
   <h2>{goal?.name??'你想完成什麼？'}</h2>
   {goal?<p>第 {goal.deadlineMonth} 月檢查 · {goalLabels[goal.metric]} {goal.metric==='debt'?'不高於':'至少'} {goalThreshold(goal)}</p>:<p>自訂名稱、金額或支應月數，以及期限。不設定也能自由出牌。</p>}
  </div>
  <div className="guildMissionStatus">
   {goal&&report&&<><div className="guildGoalRead"><span>現在</span><strong>{value!=null?`${value/100n}.${String(value%100n).padStart(2,'0')} 個月`:money(report.value!)}</strong><span>{report.currentReached?'目前符合':'目前未符合'}</span></div>
    {report.progressBps!==null&&<progress max={10000} value={report.progressBps} aria-label={goal.name+'本局進度'}/>}
    <p>{deadlineLabel}</p></>}
   <div className="guildMissionControls">{goals.length>1&&<label>目前追蹤<select value={goal?.id??''} onChange={e=>onChoose(e.target.value)}>{goals.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select></label>}
   <button className={goal?'':'primary'} onClick={onManage}>{goal?'調整本局任務':'設定我的目標'}</button></div>
  </div>
 </section>;
}
