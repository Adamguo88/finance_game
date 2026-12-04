'use client';
import {useEffect,useRef,useState} from 'react';
import type {Scenario,Snapshot} from '@/domain/model';
import {eventCatalog,unavailableReason,type EventType} from '../events/catalog';
import {AvatarModel} from '@/scene/models';
import {stageForAge} from '@/scene/model-catalog';
import {defaultAvatar} from '@/domain/avatar-metadata';

const categorySymbols:Record<string,string>={'住宅':'⌂','職涯':'↗','家庭':'♡','教育':'▤','交通與貸款':'⇄','退休':'☀','醫療與保障':'✚','投資與環境':'◈','週期':'↻'};
export function CharacterStatus({scenario,snapshot:s}:{scenario:Scenario;snapshot:Snapshot}){
 const age=scenario.profile.age+Math.floor(s.month/12),appearance=scenario.presentation??defaultAvatar;
 const job=s.career.status==='retired'?'已安排退休':s.career.status==='reemployed'?'已安排再就業':s.employed?'有薪資來源':'未設定職涯狀態';
 const members=Object.values(s.members).filter(x=>x.active),cars=Object.values(s.items.assets).filter(x=>x.active&&x.kind==='vehicle'),policies=Object.values(s.insurance.policies).filter(x=>x.active);
 return <section className="characterStatus" aria-label="目前角色狀態"><div className="characterPortrait"><svg viewBox="-50 -110 100 132" aria-hidden="true"><AvatarModel hair={appearance.hair} clothing={appearance.clothing} stage={stageForAge(age)}/></svg><div><small>這一刻的你</small><strong>{age} 歲</strong><span>第 {s.month} 月</span></div></div><dl>{[['職涯',job],['家庭',members.length?`${members.length} 位有效成員`:'未設定有效成員'],['住宅',s.ownsHome?'持有自己的家':'未持有住宅'],['交通',cars.length?`${cars.length} 項持有車輛`:'未持有車輛'],['保障',policies.length?`${policies.length} 份有效保障`:'未設定有效保障']].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><p className="characterNote">目標與里程碑尚未設定；不依財富評價人生。</p></section>;
}
export function StrategyDeck({scenario,month,onChoose,onPause}:{scenario:Scenario;month:number;onChoose:(type:EventType)=>void;onPause:()=>void}){
 const [query,setQuery]=useState(''),[category,setCategory]=useState('全部'),[selected,setSelected]=useState<EventType|null>(null),heading=useRef<HTMLHeadingElement>(null),opener=useRef<HTMLButtonElement|null>(null),search=useRef<HTMLInputElement>(null);
 const card=eventCatalog.find(c=>c.type===selected),reason=card?unavailableReason(card.type,scenario,month):null;
 const term=query.trim().toLocaleLowerCase('zh-TW'),cards=eventCatalog.filter(c=>(category==='全部'||c.category===category)&&[c.name,c.description,c.keywords].join(' ').toLocaleLowerCase('zh-TW').includes(term));
 useEffect(()=>{if(selected!==null)heading.current?.focus({preventScroll:true});},[selected]);
 return <><aside className="strategyDetail" aria-label="選牌詳情">
  {card?<><div className="detailCategory"><span aria-hidden="true">{categorySymbols[card.category]}</span>{card.category}</div><h2 ref={heading} tabIndex={-1}>{card.name}</h2><p>{card.description}</p><dl><dt>需要你決定</dt><dd>{card.parameters}</dd><dt>可能帶來的改變</dt><dd>{card.effect}</dd><dt>使用條件</dt><dd>{reason??'可開啟設定；指定來源、期間與完整財務條件仍須預覽驗證。'}</dd></dl><p className="previewNotice">尚未計算財務影響。設定參數後，先比較完整期間，再決定是否確認。</p><button className="primary" disabled={!!reason} onClick={()=>onChoose(card.type)}>設定所選卡牌</button><button onClick={()=>{setSelected(null);requestAnimationFrame(()=>{if(opener.current?.isConnected)opener.current.focus();else search.current?.focus();});}}>取消選牌</button></>:<><span className="detailCompass" aria-hidden="true">◇</span><small>YOUR NEXT CHOICE</small><h2>接下來，想怎麼生活？</h2><p>從下方手牌選一個決定，看看它需要哪些條件、會改變什麼。</p><ol><li>選擇一張卡牌</li><li>設定時間與金額</li><li>預覽完整人生，再確認</li></ol><p className="previewNotice">選牌不會改動財務資料。每次確認後，仍需另按儲存。</p></>}
 </aside><section className="strategyHand" aria-label="人生策略手牌"><div className="handToolbar"><div><small>THE CHOICES ARE YOURS</small><h2>你的下一個選擇</h2></div><label>搜尋手牌<input ref={search} type="search" value={query} placeholder="買房、工作、旅遊…" onFocus={onPause} onChange={e=>setQuery(e.target.value)}/></label><label>手牌分類<select value={category} onFocus={onPause} onChange={e=>setCategory(e.target.value)}>{['全部',...new Set(eventCatalog.map(c=>c.category))].map(c=><option key={c}>{c}</option>)}</select></label><span aria-live="polite" aria-atomic="true">{cards.length} 張卡牌</span></div>
 <div className="handCards" tabIndex={0} aria-label="可橫向捲動的事件手牌">{cards.map(c=>{const unavailable=unavailableReason(c.type,scenario,month);return <button key={c.type} type="button" className={'strategyCard'+(selected===c.type?' isSelected':'')} data-category={c.category} aria-label={'選牌：'+c.name} aria-pressed={selected===c.type} onClick={e=>{onPause();opener.current=e.currentTarget;setSelected(c.type);requestAnimationFrame(()=>heading.current?.focus({preventScroll:true}));}}><span className="cardIndex">{c.category}</span><strong>{c.name}</strong><span className="cardArtwork" aria-hidden="true">{categorySymbols[c.category]}</span><span className="cardEffect">{c.effect}</span><span className={'cardAvailability'+(unavailable?' unavailable':'')}>{unavailable??'選擇並查看詳情'}{unavailable?' · 可查看說明':''}</span></button>;})}{!cards.length&&<p className="handEmpty">沒有符合的手牌，請調整搜尋或分類。</p>}</div>
 </section></>;
}
