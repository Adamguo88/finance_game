import {recurringEventTypes} from '../recurring-form';
import {investmentEventTypes} from '../investment-form';
import type {FinancialEvent,Scenario} from '@/domain/model';
import {insuranceEventTypes} from '../insurance-form';
import {careerEventTypes} from '../career-form';
import {transportEventTypes} from '../transport-form';
import {planEventTypes} from '../family-plan-form';
import {familyEventTypes,type FamilyEventType} from '../family-event-form';
import {eventNames} from '../event-form';
export type EventType=typeof recurringEventTypes[number]|typeof investmentEventTypes[number]|typeof insuranceEventTypes[number]|typeof careerEventTypes[number]|FinancialEvent['type']|FamilyEventType|typeof planEventTypes[number]|typeof transportEventTypes[number];
export const eventCatalog=[
 ...recurringEventTypes.map(type=>({type,name:eventNames[type],category:'週期',description:'明確設定週期支出、定期投入或終止，不展開單次卡與不自動借款。',parameters:'建立月、首次月、間隔、排除終點、每次金額／費用與明確來源。',effect:'只在真正到期執行；已付不退款，投入本金不是收入。',keywords:'週期 定期 旅遊 支出 投資 間隔 終止 替代 長約'})),
 {type:'expenseChange',name:'調整指定支出',category:'家庭',description:'明確調整指定支出的月額，保留來源與其他費用。',parameters:'月份、支出來源、新月額。',effect:'從生效月覆寫預算，不改職涯狀態。',keywords:'危機 支出 預算'},
 {type:'buyHouse',name:'建立自己的家',category:'住宅',description:'指定購屋月份、自備款與貸款，觀察現金與房貸負擔。',parameters:'房價、自備款、年利率、期數；指定停租項目與持有費。',effect:'購屋當月支付自備款與費用，依設定月份開始還款，房價維持固定。',keywords:'買房 住宅 房貸 貸款'},
 {type:'unemployment',name:'職涯暫停',category:'職涯',description:'自行安排工作中斷或休息期間，設定期間收入。',parameters:'開始月份、持續月數、每月替代收入。',effect:'指定期間改用替代收入，結束後恢復正常薪資。',keywords:'失業 休息 收入中斷'},
 {type:'rentChange',name:'調整月租金',category:'住宅',description:'搬家或換約後，從指定月份改用新的每月租金。',parameters:'生效月份、新的月租金。',effect:'以新金額取代租金，持續至下一次租金事件。',keywords:'搬家 租屋 房租 換約'},
 {type:'incomeChange',name:'調整正常月薪',category:'職涯',description:'設定加薪、轉職或調整薪資後的正常月收入。',parameters:'生效月份、新的正常月薪。',effect:'以新金額取代正常薪資；失業期間仍採替代收入。',keywords:'加薪 轉職 薪水 工作 薪資'}
 ,...investmentEventTypes.map(type=>({type,name:eventNames[type],category:'投資與環境',description:'明確設定投資本金、報酬、通膨、可變利率及資產價值，不預測市場。',parameters:'指定來源、金額／費用或精確比例、有效期間與明確終止。',effect:'本金不當收入，非現金重估與現金分列；先預覽完整期間再確認。',keywords:'投資 投入 贖回 報酬 通膨 利率 資產 價格 成長 假設 終止'})),...insuranceEventTypes.map(type=>({type,name:eventNames[type],category:'醫療與保障',description:'明確安排保障、醫療／意外損失與實際理賠，不隨機觸發。',parameters:'保障期間、保費、免賠、分攤、總額度，或指定損失、給付月及本次金額。',effect:'完整比較核定待收與實際現金；損失全額支出，實際給付才入現金。',keywords:'醫療 意外 保障 保費 保險 理賠 損失 給付'})),...careerEventTypes.map(type=>({type,name:eventNames[type],category:'退休',description:'明確安排退休或再次工作，不按年齡自動改動收入。',parameters:'生效月份、停止哪些收入、新增收入及逐項生活預算。',effect:'完整預覽狀態與金額，未選來源及費用保留，確認後套用至本局。',keywords:'退休 再就業 年金 退休金 預算 收入 工作'})),...familyEventTypes.map(type=>({type,name:eventNames[type],category:'家庭',description:'明確安排成員、關係與真實收支，不由年齡或外觀推測。',parameters:'月份、指定成員／來源；依卡牌填入關係、用途、金額與有效期間。',effect:'先比較完整人生的家庭與財務狀態，確認後才更新工作；不自動取消費用。',keywords:'家庭 成員 結婚 生養 收入 支出 開始 結束'})),...planEventTypes.map(type=>({type,name:eventNames[type],category:'教育',description:'自行設定扶養或教育分段計畫，明確安排未來終止。',parameters:'指定成員、用途、每段月份與月額、一次成本；終止指定原計畫。',effect:'只在設定的有效月份付費；未來終止不退已付，不改原排程。',keywords:'教育 扶養 學費 計畫 分段 成本 終止'})),...transportEventTypes.map(type=>({type,name:eventNames[type],category:'交通與貸款',description:'明確安排車輛、出售及借款／還款，不自動融資。',parameters:'指定資產或負債、金額與費用、付款排程或還款模式。',effect:'完整預覽後確認；原排程與已付保留，新增借款不當收入。',keywords:'交通 車輛 貸款 借款 清償 出售 還本 再融資 車庫'}))
] as const;
export function unavailableReason(type:EventType,scenario:Scenario,currentMonth?:number):string|null{
 if(currentMonth!==undefined&&currentMonth>=(90-scenario.profile.age)*12)return '已到人生終點，請回到較早月份。';
 if(type==='refinance'&&currentMonth!==undefined&&currentMonth>=(90-scenario.profile.age)*12-1)return '再融資需要下一付款月，請回到較早月份。';
 if(scenario.events.length>=100)return '此方案已達 100 個事件上限。';
 if(type==='buyHouse'&&scenario.events.some(event=>event.type==='buyHouse'))return '此方案已有購屋事件，請從事件清單編輯。';
 return null;
}
