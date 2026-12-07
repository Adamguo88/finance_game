'use client';
import {useState} from 'react';
import type {Project,Scenario} from '@/domain/model';
import {changeState} from '@/domain/scenarios';
import {defaultAvatar,type AvatarPresentation} from '@/domain/avatar-metadata';
import {AvatarSettings} from './AvatarSettings';
import {useModalFocus} from './FinancialForms';
import {userMessage} from '../messages';
export function AppearanceEditor({project,scenario,onApply,onClose,returnFocus,scopeLabel='目前模擬'}:{scopeLabel?:string;project:Project;scenario:Scenario;onApply:(p:Project)=>void;onClose:()=>void;returnFocus:HTMLElement|null}){
 const [draft,setDraft]=useState<AvatarPresentation>(()=>structuredClone(scenario.presentation??defaultAvatar)),[error,setError]=useState('');const ref=useModalFocus(true,onClose,returnFocus);
 return <section ref={ref} className="editor" role="dialog" aria-modal="true" aria-label="設定角色外觀"><div className="worldInspector"><h2>設定角色外觀</h2><p>操作目標：{scopeLabel}。只修改此目標，本局起點與其他人生互不回寫。</p><AvatarSettings value={draft} age={scenario.profile.age} onChange={setDraft}/>{error&&<p role="alert">{error}</p>}<button onClick={()=>{try{onApply(changeState(project,{scenarioId:scenario.id,revision:scenario.revision},{presentation:draft}));}catch(e){setError(userMessage(e));}}}>套用角色外觀</button><button onClick={onClose}>取消角色變更</button></div></section>;
}
