import {it,expect} from 'vitest';
import {monthWidth,packEvents,rulerMonths,tickStep,type TimelineScale} from '../src/app/components/timeline-layout';
import type {LifeEvent} from '../src/domain/model';
it('864 月、100 個密集事件在所有縮放不遮住標籤，排版不改事件輸入',()=>{
 const events:LifeEvent[]=Array.from({length:100},(_,i)=>({id:'s'+i,type:'incomeChange',sequence:0,dependsOn:[],incomeId:'salary',month:i+1,amount:5000000})),before=structuredClone(events);
 for(const scale of ['month','year','life'] as TimelineScale[]){const cell=monthWidth(scale,864,900),{cards}=packEvents(events,cell,864,null);expect(cards).toHaveLength(100);for(let i=0;i<cards.length;i++){expect(cards[i].width).toBeGreaterThanOrEqual(144);for(let j=i+1;j<cards.length;j++)if(cards[i].row===cards[j].row)expect(cards[i].left+cards[i].width+8<=cards[j].left).toBe(true);}}
 expect(events).toEqual(before);expect(104+865*monthWidth('life',864,900)+144).toBeCloseTo(900,8);
});
it('失業期間依縮放顯示，預覽不寫入來源，所有刻度涵蓋起終點',()=>{
 const event:LifeEvent={id:'rest',type:'unemployment',sequence:0,dependsOn:[],incomeId:'salary',month:720,duration:120,replacementIncome:0};const {cards}=packEvents([event],48,864,{id:'rest',month:750});expect(cards[0]).toMatchObject({at:750,duration:115,width:5520});expect(event.month).toBe(720);
 for(const scale of ['month','year','life'] as TimelineScale[])for(const horizon of [12,120,864]){const ticks=rulerMonths(horizon,tickStep(scale,horizon));expect(ticks[0]).toBe(0);expect(ticks.at(-1)).toBe(horizon);expect(new Set(ticks).size).toBe(ticks.length);if(ticks.length>2)expect(ticks[ticks.length-1]-ticks[ticks.length-2]).toBeGreaterThanOrEqual(tickStep(scale,horizon)*.6);}
});
import {packPlanSchedule} from '../src/app/components/timeline-layout';
import {familyScenario,familyPlan} from './fixtures/family';
it('家庭分段保留原區間及一次點，明確終止只縮短有效區間，不改payload',()=>{
 const s=familyScenario(),p=familyPlan();p.stages.push({expenseId:'later',name:'下一段',startMonth:6,endMonth:9,amount:100});p.oneOffs.push({flowId:'future',name:'未來費',month:7,amount:200});s.events=[p,{id:'stop',type:'familyPlanEnd',planId:'plan',month:4,sequence:0,dependsOn:[]}];const original=structuredClone(s);
 for(const cell of [48,16,1]){const rows=packPlanSchedule(s,cell);expect(rows).toHaveLength(1);const items=rows[0].cards;expect(items.find(x=>x.id==='tuition')).toMatchObject({start:3,end:6,effectiveEnd:4,cancelled:true});expect(items.find(x=>x.id==='later')).toMatchObject({start:6,end:9,effectiveEnd:6,cancelled:true});expect(items.find(x=>x.id==='registration')).toMatchObject({kind:'once',start:3,effectiveEnd:4,cancelled:false});expect(items.find(x=>x.id==='future')).toMatchObject({kind:'once',start:7,effectiveEnd:7,cancelled:true});for(const a of items)for(const b of items)if(a!==b&&a.row===b.row&&a.start<=b.start)expect(a.left+a.width+8<=b.left).toBe(true);}
 expect(s).toEqual(original);
});
it('指定expenseEnd縮短分段，其他分段與一次成本仍獨立顯示',()=>{const s=familyScenario();s.events=[familyPlan(),{id:'end-stage',type:'expenseEnd',expenseId:'tuition',month:4,sequence:0,dependsOn:[]}];const {cards}=packPlanSchedule(s,16)[0];expect(cards.find(x=>x.id==='tuition')?.effectiveEnd).toBe(4);expect(cards.find(x=>x.id==='registration')?.cancelled).toBe(false);});
