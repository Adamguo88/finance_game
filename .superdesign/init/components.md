# Shared UI primitives
Native DOM button/input/select/table controls styled globally; no component framework or Tailwind.
## `src/app/components/FinancialForms.tsx`

```tsx
'use client';
import {useEffect,useRef} from 'react';
import {eventNames} from '../event-form';
import type {LifeEvent} from '@/domain/model';
export function eventTitle(e:LifeEvent){return e.type==='unemployment'?'職涯暫停 '+e.duration+' 個月':e.type==='buyHouse'?'建立自己的家':eventNames[e.type];}
export function useModalFocus(open:boolean,onClose:()=>void,returnFocus:HTMLElement|null){
 const ref=useRef<HTMLElement>(null),closeRef=useRef(onClose);
 closeRef.current=onClose;
 useEffect(()=>{
  if(!open)return;
  const previous=returnFocus,element=ref.current;
  const controls=()=>Array.from(element?.querySelectorAll<HTMLElement>('input,button,select,textarea,summary,a[href],[tabindex="0"]')??[]).filter(control=>!control.hasAttribute('disabled')&&!control.matches(':disabled')&&control.getClientRects().length>0);
  controls()[0]?.focus();
  function keyboard(event:KeyboardEvent){
   if(document.querySelectorAll('[aria-modal="true"]').item(document.querySelectorAll('[aria-modal="true"]').length-1)!==element)return;
   if(event.key==='Escape'){event.preventDefault();closeRef.current();}
   if(event.key==='Tab'){
    const list=controls(),first=list[0],last=list.at(-1);
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
   }
  }
  document.addEventListener('keydown',keyboard);
  return()=>{
   document.removeEventListener('keydown',keyboard);
   // Chrome may clear activeElement as soon as the opener becomes inert. Restore only after
   // React removes inert, and never steal focus from a newer modal.
   requestAnimationFrame(()=>{
    if(!document.querySelector('[aria-modal="true"]')){const target=previous?.isConnected&&!previous.closest('[inert]')?previous:document.querySelector<HTMLElement>('[data-workspace-focus]');target?.focus();}
   });
  };
 },[open,returnFocus]);
 return ref;
}

```
## `src/app/components/MonthInput.tsx`

```tsx
'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {ageToMonth,monthToAge,readElapsedMonth} from '../age-month';
export function MonthInput({startAge,minimum=1,maximum=(90-startAge)*12,label='發生月份',ageLabel='發生年齡（歲）',name='month',defaultValue=0,value,onValueChange,inputType='text',onFocus}:{startAge:number;minimum?:number;maximum?:number;label?:string;ageLabel?:string;name?:string;defaultValue?:number;value?:string;onValueChange?:(value:string)=>void;inputType?:'number'|'text';onFocus?:()=>void}){
 function derive(elapsed:string){try{const at=monthToAge(startAge,Number(elapsed));if(!/^\d+$/.test(elapsed))throw Error();return {elapsed,years:String(at.years),months:String(at.months),ageError:''};}catch{return {elapsed,years:'',months:'',ageError:''};}}
 const [raw,setRaw]=useState(()=>derive(value??String(defaultValue))),previousAge=useRef(startAge),id=useId();
 useEffect(()=>{if(previousAge.current!==startAge||(value!==undefined&&value!==raw.elapsed)){previousAge.current=startAge;setRaw(derive(value??raw.elapsed));}},[value,startAge,raw.elapsed]);
 let error=raw.ageError;try{readElapsedMonth(raw.elapsed,startAge,minimum,maximum);}catch(e){if(!error)error=(e as Error).message;}
 function elapsed(v:string){setRaw(derive(v));onValueChange?.(v);}
 function age(years:string,months:string){let v='',ageError='';try{v=String(ageToMonth(startAge,years,months));}catch(e){ageError=(e as Error).message;}setRaw({elapsed:v,years,months,ageError});onValueChange?.(v);}
 return <div className="monthInput"><label>{label}<input name={name} aria-label={label} type={inputType} inputMode="numeric" min={minimum} max={maximum} step={1} required value={raw.elapsed} aria-invalid={!!error} aria-describedby={id} onFocus={onFocus} onChange={e=>elapsed(e.target.value)}/></label><span className="monthAgeOutput">{raw.years&&raw.months?`${raw.years} 歲 ${raw.months} 月`:'尚無有效年齡定位'}</span><details><summary>按年齡設定</summary><div className="ageInputs"><label>{ageLabel}<input inputMode="numeric" aria-label={ageLabel} onFocus={onFocus} value={raw.years} onChange={e=>age(e.target.value,raw.months)}/></label><label>年齡內月份（0–11）<input inputMode="numeric" onFocus={onFocus} value={raw.months} onChange={e=>age(raw.years,e.target.value)}/></label></div></details><small id={id} className={error?'warning':'muted'}>{error||`第 ${minimum}–${maximum} 月；起點 ${startAge} 歲，事件順序與鎖定不變。`}</small></div>;
}

```
## `src/app/components/AvatarSettings.tsx`

```tsx
'use client';
import type {AvatarPresentation} from '@/domain/avatar-metadata';
import {AvatarModel} from '@/scene/models';
import {stageForAge,stageLabels} from '@/scene/model-catalog';
export function AvatarSettings({value,age,onChange}:{value:AvatarPresentation;age:number;onChange:(next:AvatarPresentation)=>void}){
 return <section className="avatarSettings" aria-label="角色外觀設定"><h3>你的角色</h3><div className="avatarSettingsPreview"><svg viewBox="-90 -145 180 180" role="img" aria-label="角色造型預覽"><AvatarModel hair={value.hair} clothing={value.clothing} stage={stageForAge(age)}/></svg><div><strong>{stageLabels[stageForAge(age)]} · {age} 歲</strong><p className="muted">外觀只改變呈現，不影響財務結果。生命階段隨顯示年齡變化，不代表就業或家庭狀態。</p></div></div><label>髮型<select aria-label="髮型" value={value.hair} onChange={e=>onChange({...value,hair:e.target.value as AvatarPresentation['hair']})}><option value="short">短髮</option><option value="long">長髮</option></select></label><label>服裝色彩<select aria-label="服裝色彩" value={value.clothing} onChange={e=>onChange({...value,clothing:e.target.value as AvatarPresentation['clothing']})}><option value="forest">森林綠</option><option value="ocean">海洋藍</option><option value="clay">陶土紅</option></select></label></section>;
}

```
