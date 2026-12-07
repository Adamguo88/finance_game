'use client';
import {useMemo,useState} from 'react';
import {simulate} from '@/domain/engine';
import {baselineBasis,createSimulation,simulationSource,type SessionGame,type BaselineBasis} from '@/domain/session-game';
import type {Project} from '@/domain/project';
import {useModalFocus} from './FinancialForms';
import {ProfileEditor} from './ProfileEditor';
import {AppearanceEditor} from './AppearanceEditor';
import {FamilyWorkspace} from './FamilyWorkspace';
import {formatCents as money} from '../money';
import {userMessage} from '../messages';
export function BaselinePanel({game,activeId,onRevise,onCreate,onClose,returnFocus}:{game:SessionGame;activeId:string;onRevise:(basis:BaselineBasis,next:Project)=>void;onCreate:(base:SessionGame,next:SessionGame,id:string)=>void;onClose:()=>void;returnFocus:HTMLElement|null}){
 const [view,setView]=useState<'overview'|'profile'|'family'|'appearance'>('overview'),[name,setName]=useState(''),[id]=useState(()=>crypto.randomUUID()),[error,setError]=useState(''),[review,setReview]=useState<{base:SessionGame;next:SessionGame}|null>(null);
 const ref=useModalFocus(view==='overview',onClose,returnFocus),scenario=game.baseline.scenarios[0],basis=baselineBasis(game),snapshot=useMemo(()=>simulate(scenario,1)[0],[scenario]),source=useMemo(()=>simulationSource(game,activeId),[game,activeId]);
 function revise(next:Project){onRevise(basis,next);setReview(null);setView('overview');}
 if(view==='profile')return <ProfileEditor key={scenario.revision} scopeLabel={'本局起點 R'+scenario.revision+'（既有人生不變）'} project={game.baseline} scenario={scenario} onApply={revise} onClose={()=>setView('overview')} returnFocus={returnFocus}/>;
 if(view==='appearance')return <AppearanceEditor scopeLabel={'本局起點 R'+scenario.revision+'（既有人生不變）'} project={game.baseline} scenario={scenario} onApply={revise} onClose={()=>setView('overview')} returnFocus={returnFocus}/>;
 if(view==='family')return <FamilyWorkspace baselineOnly project={game.baseline} scenario={scenario} snapshot={snapshot} returnFocus={returnFocus} onClose={()=>setView('overview')} onApply={revise} onLocate={()=>setView('overview')} onConfigure={()=>{}} onConfigureEducation={()=>{}}/>;
 return <section ref={ref} className="editor" role="dialog" aria-modal="true" aria-label="本局起點"><div className="familyPanel baselinePanel"><small>YOUR STARTING POINT · R{scenario.revision}</small><h2>本局起點</h2><p>這份起點與每條模擬人生各自獨立。修訂後只有新建人生會使用新版本；本局結束後一起清除。</p>
 <section aria-label="起點財務"><h3>{scenario.name} · {scenario.profile.age} 歲</h3><dl className="baselineNumbers"><div><dt>初始現金</dt><dd>{money(snapshot.cash)}</dd></div><div><dt>初始資產</dt><dd>{money(snapshot.assets)}</dd></div><div><dt>初始負債</dt><dd>{money(snapshot.debt)}</dd></div><div><dt>初始淨資產</dt><dd>{money(snapshot.netWorth)}</dd></div></dl><details><summary>起點分項與家庭</summary>{(['incomes','expenses','assets','liabilities'] as const).map(group=><section key={group}><h4>{{incomes:'收入',expenses:'支出',assets:'資產',liabilities:'負債'}[group]}</h4><ul>{scenario.profile[group].map(item=><li key={item.id}>{item.name} · {money('amount'in item?item.amount:'openingValue'in item?item.openingValue:item.openingBalance)}</li>)}</ul>{!scenario.profile[group].length&&<p>尚未設定</p>}</section>)}<p>已設定家庭成員：{Object.values(snapshot.members).filter(m=>m.active).map(m=>m.name).join('、')||'未設定'}</p></details></section>
 <div className="actions"><button onClick={()=>setView('profile')}>修訂起點財務</button><button onClick={()=>setView('family')}>修訂起點家庭</button><button onClick={()=>setView('appearance')}>修訂起點外觀</button></div>
 <p className="sourceBadge">目前人生來源：R{source.source.revision}{source.latest?'（目前起點版本）':'（較早起點版本）'}；{source.changed?'模擬初始條件已調整':'保留來源初始條件'}。</p>
 <details><summary>起點修訂紀錄（{scenario.history.length} 次）</summary><ul>{scenario.history.map(h=><li key={h.revision}>R{h.revision} · {h.profile.age} 歲 · 現金 {money(h.profile.cash)}</li>)}</ul><p>目前為 R{scenario.revision}。舊人生仍使用建立當時的條件。</p></details>
 <form onSubmit={e=>{e.preventDefault();try{setReview({base:game,next:createSimulation(game,basis,id,name)});setError('');}catch(e){setError(userMessage(e));}}}><h3>從起點探索另一段人生</h3><label>新人生名稱<input required maxLength={80} value={name} onChange={e=>{setName(e.target.value);setReview(null);setError('');}}/></label><p>複製 R{scenario.revision} 的財務、家庭與外觀，從第 0 月開始，事件與修改歷史為空。既有人生保持不變。</p><button type="submit" disabled={game.project.scenarios.length>=20}>預覽建立獨立人生</button>{game.project.scenarios.length>=20&&<p className="warning">本局已達20個人生上限。</p>}</form>
 {review&&<section aria-label="獨立人生建立預覽"><h3>{name.trim()} · 來源 R{scenario.revision}</h3><p>初始現金 {money(snapshot.cash)}，淨資產 {money(snapshot.netWorth)}；第 0 月、0 張事件。將新增人生，本局原有 {game.project.scenarios.length} 條人生不變。</p><button className="primary" onClick={()=>{try{if(review.base!==game)throw Error('預覽已過期，請重新建立');onCreate(review.base,review.next,id);}catch(e){setError(userMessage(e));}}}>確認建立獨立人生</button><button onClick={()=>setReview(null)}>取消建立預覽</button></section>}
 {error&&<p role="alert">{error}</p>}<button onClick={onClose}>返回本局牌桌</button></div></section>;
}
