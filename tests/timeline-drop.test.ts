import {it,expect} from 'vitest';
import {newCardDropMonth,validateNewCardMonth} from '../src/app/timeline-drop';
import {itemizedFixture} from './fixtures/itemized';
it('捲動與縮放座標落在同一確切月份，不再加一月或夾值',()=>{const s=itemizedFixture().scenarios[0];expect(newCardDropMonth(s,96,-200,48,104)).toBe(4);expect(newCardDropMonth(s,-32,-200,16,104)).toBe(4);expect(newCardDropMonth(s,108,0,1,104)).toBe(4);expect(()=>newCardDropMonth(s,104,0,48,104)).toThrow();expect(()=>newCardDropMonth(s,104+48*13,0,48,104)).toThrow();});
it('分支過去及非法位置拒絕，終點合法但後續付款仍由原表單驗證',()=>{const s=itemizedFixture().scenarios[0];s.forkMonth=4;expect(()=>validateNewCardMonth(s,4)).toThrow('鎖定');expect(validateNewCardMonth(s,5)).toBe(5);expect(validateNewCardMonth(s,12)).toBe(12);for(const at of [NaN,Infinity,1.2,-1])expect(()=>validateNewCardMonth(s,at)).toThrow();expect(()=>newCardDropMonth(s,20,0,0,104)).toThrow();});
