'use client';
import {useState} from 'react';
import type {LifeEvent} from '@/domain/model';
import {useModalFocus} from './FinancialForms';
import {eventNames} from '../event-form';
import {userMessage} from '../messages';
export function PastDecision({event,forkMonth,onOriginal,onBranch,onClose,returnFocus}:{event:LifeEvent;forkMonth:number;onOriginal:()=>void;onBranch:()=>void;onClose:()=>void;returnFocus:HTMLElement|null}){
 const ref=useModalFocus(true,onClose,returnFocus),[error,setError]=useState('');
 return <section ref={ref} className="editor" role="dialog" aria-modal="true" aria-label="修改過去的決策"><div className="worldInspector"><h2>要改寫原人生，還是另走一條路？</h2><p>第 {event.month} 月 · {eventNames[event.type]} 已在目前時間之前或當月。</p><p>修改原人生會在完整預覽確認後重新計算後續月份。另一條路會在第 {forkMonth} 月建立分支，保留完整原劇本，再開啟同一事件的編輯器。</p><p className="muted">選擇建立分支後，即使取消事件編輯，已確認建立的分支仍會保留；原人生不變。</p><button onClick={onOriginal}>修改原人生，先預覽</button><button onClick={()=>{try{onBranch();}catch(e){setError(userMessage(e));}}}>確認建立事件前分支並編輯</button><button onClick={onClose}>取消，保留目前人生</button>{error&&<p role="alert">{error}</p>}</div></section>;
}
