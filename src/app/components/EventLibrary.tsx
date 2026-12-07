'use client';
import {useEffect} from 'react';
import type {Scenario} from '@/domain/model';
import {eventCatalog,unavailableReason,type EventType} from '../events/catalog';
import {useModalFocus} from './FinancialForms';
export function EventLibrary({scenario,onChoose,onClose,returnFocus,initialCategory='全部',currentMonth,query,onQuery,onCategory,selected}:{query:string;onQuery:(query:string)=>void;onCategory:(category:string)=>void;selected:string|null;initialCategory?:string;currentMonth?:number;scenario:Scenario;onChoose:(type:EventType)=>void;onClose:()=>void;returnFocus:HTMLElement|null}){
 const ref=useModalFocus(true,onClose,returnFocus),category=initialCategory;
 useEffect(()=>{if(selected)ref.current?.querySelector<HTMLButtonElement>(`[data-event-type="${selected}"]`)?.focus();},[]);
 const term=query.trim().toLocaleLowerCase('zh-TW');
 const items=eventCatalog.filter(item=>(category==='全部'||item.category===category)&&[item.name,item.description,item.parameters,item.keywords].join(' ').toLocaleLowerCase('zh-TW').includes(term));
 return <section ref={ref} className="editor" role="dialog" aria-modal="true" aria-label="人生事件庫"><div className="libraryPanel">
  <div className="libraryHeading"><div><small>YOUR NEXT CHOICE</small><h2>人生事件庫</h2><p>先了解選擇的影響，再設定屬於你的時間與金額。</p></div></div>
  <label>搜尋事件<input type="search" value={query} placeholder="例如：買房、加薪、搬家" onChange={e=>onQuery(e.target.value)}/></label>
  <div className="libraryFilters" role="group" aria-label="事件類別">{['全部','週期','住宅','職涯','家庭','教育','交通與貸款','退休','醫療與保障','投資與環境'].map(value=><button key={value} aria-pressed={category===value} onClick={()=>onCategory(value)}>{value}</button>)}<button onClick={()=>{onQuery('');onCategory('全部');}}>重設篩選</button></div>
  <p className="muted" aria-live="polite">找到 {items.length} 種事件 · 選擇後仍需設定、預覽與確認，不會自動加入人生。</p>
  <div className="libraryGrid">{items.map(item=>{const reason=unavailableReason(item.type,scenario,currentMonth);return <article key={item.type}>
   <small>{item.category}</small><h3>{item.name}</h3><p>{item.description}</p><dl><dt>需要設定</dt><dd>{item.parameters}</dd><dt>會發生什麼</dt><dd>{item.effect}</dd></dl>
   <button data-event-type={item.type} className="primary" disabled={!!reason} aria-label={'設定：'+item.name} onClick={()=>onChoose(item.type)}>設定事件</button>{reason&&<p className="muted">{reason}</p>}
  </article>;})}</div>{items.length===0&&<p className="libraryEmpty">找不到符合的事件，試試其他關鍵字或重設篩選。</p>}
 <button className="libraryClose" onClick={onClose}>關閉事件庫</button></div></section>;
}
