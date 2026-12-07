'use client';
import {evaluateGoal,type Goal} from '@/domain/goals';
import type {Snapshot} from '@/domain/engine';
import {formatCents as money} from '../money';
export const goalLabels={cash:'可動用現金',netWorth:'淨資產',debt:'負債上限',cashFlow:'本月現金變化',cashRunway:'現金支應月數'};
export function goalThreshold(goal:Goal){return goal.metric==='cashRunway'?`${goal.targetMonths} 個月（固定必要月支出 ${money(goal.monthlyEssentialExpense)}）`:money(goal.target);}
export function GoalProgress({goal,rows,month}:{goal:Goal;rows:readonly Snapshot[];month:number}){
 const report=evaluateGoal(goal,rows,month),runway=report.cashRunwayHundredths;
 return <section className="goalProgress" aria-label={'進度：'+goal.name}><p><strong>{report.currentReached?'目前符合門檻':'目前尚未符合門檻'}</strong> · {goalLabels[goal.metric]} {runway!==null?`${runway/100n}.${String(runway%100n).padStart(2,'0')} 個月`:money(report.value!)}</p><p>目標：{goalThreshold(goal)} · 期限：第 {goal.deadlineMonth} 月</p>{report.progressBps!==null&&<label>門檻進度<progress aria-label={goal.name+'門檻進度'} max={10000} value={report.progressBps}/></label>}
 <p>到目前為止首次符合：{report.firstReachedMonth===null?'尚未':`第 ${report.firstReachedMonth} 月`}。{report.firstReachedMonth===null&&<>預計首次符合：{report.projectedFirstReachedMonth===null?'此人生期間內未達':`第 ${report.projectedFirstReachedMonth} 月`}。</>}</p><p>{report.deadlineReached===null?'期限超出此人生期間，無法判定期限結果':`${report.deadlineProjected?'預計期限結果':'期限結果'}：${report.deadlineReached?'符合門檻':'未符合門檻'}`}。</p>{goal.metric==='cashRunway'&&<p className="muted">以你明定的固定必要月支出計算，沒有自動納入通膨或推測還款；顯示月數四捨五入不影響精確達標判定。</p>}</section>;
}
