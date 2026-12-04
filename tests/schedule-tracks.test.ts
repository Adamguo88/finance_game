import {expect,it} from 'vitest';
import {cyclePage,cycleTotal,scheduleTracks,visibleCycleMarkers} from '../src/app/components/schedule-tracks';
import {resolveCycleSchedule} from '../src/domain/cycle-schedule';
import {recurringProject} from './fixtures/recurring';
import {simulate} from '../src/domain/engine';
import {policy} from './fixtures/insurance';
import {familyPlan} from './fixtures/family';
import {packPlanSchedule} from '../src/app/components/timeline-layout';
import {itemizedFixture} from './fixtures/itemized';

it('取消保留原次序，50筆分頁含終止前與終止後日期，不改原始輸入或金流',()=>{
 const p=recurringProject(),s=p.scenarios[0];s.profile.age=18;s.events[0]={...s.events[0],type:'recurringExpense',schedule:{firstMonth:1,intervalMonths:1,endMonth:null}} as typeof s.events[0];
 s.events.push({id:'end',type:'recurringEnd',month:53,sequence:0,dependsOn:[],planId:'travel-plan'});
 const before=structuredClone(s),rows=simulate(s),{cycles}=scheduleTracks(s,rows),c=cycles[0].schedule;
 expect(cycleTotal(c)).toBe(864);expect(c.count).toBe(52);expect(cyclePage(c,1)).toHaveLength(50);
 expect(cyclePage(c,1)[1]).toEqual({index:51,month:52,cancelled:false});expect(cyclePage(c,1)[2]).toEqual({index:52,month:53,cancelled:true});
 expect(cyclePage(c,17)).toHaveLength(14);expect(cyclePage(c,99).at(-1)?.month).toBe(864);
 expect(s).toEqual(before);expect(simulate(s)).toEqual(rows);
});
it('可視月份只投影到期標記；密集分桶明示筆數、保留取消邊界與原次序',()=>{
 const c=resolveCycleSchedule({firstMonth:1,intervalMonths:1,endMonth:null},864,53);
 const view=visibleCycleMarkers(c,48,80,1);
 expect(view.reduce((sum,m)=>sum+m.count,0)).toBe(33);expect(view.every(m=>m.month>=48&&m.month<=80)).toBe(true);
 expect(view.some(m=>m.cancelled)).toBe(true);expect(view.some(m=>!m.cancelled)).toBe(true);expect(view[0].firstIndex).toBe(47);
 expect(visibleCycleMarkers(c,0,864,.5).length).toBeLessThanOrEqual(18);
 for(const cell of [.5,1.284,1.5,16,48]){const markers=visibleCycleMarkers(c,0,864,cell);for(let i=1;i<markers.length;i++)if(markers[i].cancelled===markers[i-1].cancelled)expect((markers[i].month-markers[i-1].month)*cell).toBeGreaterThanOrEqual(28);}
 expect(visibleCycleMarkers(c,10.1,10.9,48)).toEqual([]);
});
it('首次前終止仍顯示原定取消日期，最後排除終點不多畫一次',()=>{
 const c=resolveCycleSchedule({firstMonth:5,intervalMonths:3,endMonth:12},12,3);
 expect(cyclePage(c,0)).toEqual([{index:0,month:5,cancelled:true},{index:1,month:8,cancelled:true},{index:2,month:11,cancelled:true}]);
 expect(visibleCycleMarkers(c,12,12,48)).toEqual([]);
});
it('保障、常規貸款與家庭原排程共存；提前清償不改原合約，最末常規付款保留該月',()=>{
 const s=itemizedFixture().scenarios[0];s.profile.members=[{id:'child',name:'成員',relation:'child',startMonth:0,endMonth:null}];
 const pol=policy();pol.endMonth=10;s.events=[familyPlan(),pol,{id:'end-policy',type:'policyEnd',month:5,sequence:0,dependsOn:[],policyId:'policy'},{id:'payoff',type:'loanPayoff',liabilityId:'loan-b',month:4,sequence:0,dependsOn:[],fee:0}];
 const rows=simulate(s),{agreements}=scheduleTracks(s,rows);
 expect(agreements.find(a=>a.id==='policy')).toMatchObject({start:1,rawEnd:10,effectiveEnd:5});
 expect(agreements.find(a=>a.id==='loan-a')).toMatchObject({start:1,rawEnd:13,effectiveEnd:13});
 expect(agreements.find(a=>a.id==='loan-b')).toMatchObject({start:2,rawEnd:13,effectiveEnd:4});
 expect(packPlanSchedule(s,16)[0].cards).toHaveLength(2);
});
