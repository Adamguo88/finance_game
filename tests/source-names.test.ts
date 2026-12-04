import {it,expect} from 'vitest';
import {sourceNames} from '../src/app/source-names';
import {recurringOptions} from '../src/app/recurring-form';
import {recurringProject} from './fixtures/recurring';
it('定投引用不覆寫資產名稱，事件ID與實體同名仍分開',()=>{const p=recurringProject(),s=p.scenarios[0];s.profile.assets=[{id:'same',name:'原投資來源',kind:'investment',openingValue:0,startMonth:0,endMonth:null}];s.events=[{id:'same',type:'recurringInvestment',month:1,sequence:0,dependsOn:[],planId:'plan',name:'計畫名稱',assetId:'same',amount:100,fee:0,schedule:{firstMonth:1,intervalMonths:1,endMonth:12}}];expect(sourceNames(s).get('same')).toBe('原投資來源');expect(sourceNames(s).get('plan')).toBe('計畫名稱');expect(recurringOptions(s).names.get('same')).toBe('原投資來源');});
it('成員引用與支出計畫名稱各自保留，定義ID不混作卡牌ID',()=>{const s=recurringProject().scenarios[0];s.profile.members=[{id:'member',name:'原成員',relation:'other',startMonth:0,endMonth:null}];const e=s.events[0];if(e.type==='recurringExpense')e.memberId='member';const names=sourceNames(s);expect(names.get('member')).toBe('原成員');expect(names.get('travel-flow')).toBe('明確旅遊預算');expect(names.has('cycle-event')).toBe(false);});
