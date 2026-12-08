'use client';
import {useState} from 'react';
import type {CustomCard} from '@/domain/custom-cards';
import {customEffectNames} from '@/domain/custom-cards';
import {formatCents as money} from '../money';
import type {Goal} from '@/domain/goals';
import type {Scenario} from '@/domain/model';
import {eventCatalog,unavailableReason,type EventType} from '../events/catalog';
interface HandCard{key:string;name:string;category:string;description:string;parameters:string;effect:string;keywords:string;eventType?:EventType;customId?:string;effectCount:number}
const art:Record<string,string>={'住宅':'home','職涯':'flag','家庭':'paper','教育':'paper','交通與貸款':'crash','退休':'flag','醫療與保障':'shield','投資與環境':'chart','週期':'coin','自訂':'tool'};
const goalCards:Record<Goal['metric'],readonly EventType[]>={
 cash:['incomeChange','expenseChange','rentChange'],
 cashRunway:['expenseChange','incomeChange','rentChange'],
 cashFlow:['incomeChange','rentChange','expenseChange'],
 debt:['loanPrepay','loanPayoff','refinance'],
 netWorth:['buyHouse','incomeChange','expenseChange'],
};
export function CardHand({scenario,month,focusMetric,onChoose,onStart,customCards=[],onCustomChoose,onManageCustom}:{scenario:Scenario;month:number;focusMetric?:Goal['metric'];onChoose:(type:EventType)=>void;onStart:()=>void;customCards?:CustomCard[];onCustomChoose?:(id:string)=>void;onManageCustom?:()=>void}){
 const [query,setQuery]=useState(''),[category,setCategory]=useState('全部'),[selected,setSelected]=useState<string|null>(null);
 const all:HandCard[]=[...eventCatalog.map(card=>({...card,key:'event:'+card.type,eventType:card.type,effectCount:1})),...customCards.map(card=>({key:'custom:'+card.id,customId:card.id,name:card.name,category:'自訂',description:card.description,parameters:'本次生效月、每個效果金額、延後月份與固定月收支期間。',effect:card.effects.map(e=>e.label+' · '+customEffectNames[e.kind]+' '+money(e.amount)).join('；'),keywords:card.description+' '+card.effects.map(e=>e.label).join(' '),effectCount:card.effects.length}))];
 const categories=['全部',...new Set(all.map(card=>card.category))];
 const unavailable=(card:HandCard)=>card.eventType?unavailableReason(card.eventType,scenario,month):month>=(90-scenario.profile.age)*12?'已到人生終點，請回到較早月份。':scenario.events.length+card.effectCount>100?'生成效果會超過100個事件上限。':null;
 const featured=focusMetric?goalCards[focusMetric]:[];
 const rank=(item:HandCard)=>{const i=item.eventType?featured.indexOf(item.eventType):-1;return i<0?featured.length:i;};
 const term=query.trim().toLocaleLowerCase('zh-TW'),cards=all.filter(card=>(category==='全部'||card.category===category)&&[card.name,card.description,card.keywords].join(' ').toLocaleLowerCase('zh-TW').includes(term)).sort((a,b)=>rank(a)-rank(b));
 const card=all.find(card=>card.key===selected),reason=card?unavailable(card):null;
 return <section className="decisionTable" aria-label="人生策略牌桌">
  <div className="cardHand"><div className="handHeading"><div><small>第 {month} 月 · 選擇階段</small><h2>這個月，你要出哪張牌？</h2>{onManageCustom&&<button onClick={()=>{onStart();onManageCustom();}}>管理自訂卡牌</button>}</div><label>搜尋牌卡<input type="search" placeholder="買房、加薪、退休…" value={query} onChange={e=>setQuery(e.target.value)}/></label></div>
   <div className="handCategories" role="group" aria-label="手牌分類">{categories.map(value=><button key={value} aria-pressed={category===value} onClick={()=>setCategory(value)}>{value}</button>)}</div>
   <p className="muted" aria-live="polite">{cards.length} 張可探索的事件 · {featured.length?'相關牌優先排列，不限出牌選擇':'選牌不會改動財務'}</p>
   <div className="handCards" aria-label="事件手牌">{cards.map(item=>{const reason=unavailable(item);return <button key={item.key} className="lifeCard" aria-label={'選牌：'+item.name} aria-pressed={selected===item.key} onClick={()=>{onStart();setSelected(item.key);}}><span className="cardCategory">{item.category}{rank(item)<featured.length?' · 目標相關':''}</span><span className={'cardArtwork guildArt guildArt-'+(art[item.category]??'coin')} aria-hidden="true"/><strong>{item.name}</strong><span className="cardEffect">{item.effect}</span><span className={reason?'negative':'cardHint'}>{reason??'查看選擇 →'}</span></button>;})}</div>{cards.length===0&&<p>沒有符合的牌卡，請調整搜尋或分類。</p>}
  </div>
  <aside className="cardDetail" aria-label="選牌詳情">{card?<><small>{card.category} · 決策預覽</small><h2>{card.name}</h2><p>{card.description}</p><h3>你需要決定</h3><p>{card.parameters}</p><h3>出牌後會改變什麼</h3><p>{card.effect}</p><p className="muted">下一步設定時間與金額，使用同一財務引擎比較完整期間，確認後才套用至本局。</p>{reason&&<p className="warning">{reason}</p>}<button className="primary" disabled={!!reason} onClick={()=>{onStart();if(card.customId)onCustomChoose?.(card.customId);else if(card.eventType)onChoose(card.eventType);}}>設定這張牌</button><button onClick={()=>setSelected(null)}>取消選牌</button></>:<><small>MAKE A CHOICE</small><h2>你想探索哪一種人生？</h2><p>先選一張牌，了解條件與影響，再決定是否出牌。</p><ol><li>選擇事件與設定參數</li><li>預覽財務變化</li><li>確認，推進時間看見後果</li></ol><p className="muted">也能不出牌，直接前往下一個月。想比較另一種做法，可以先建立人生分支。</p></>}</aside>
 </section>;
}
