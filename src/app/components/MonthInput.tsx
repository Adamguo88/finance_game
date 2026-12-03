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
 return <div className="monthInput"><label>{label}<input name={name} aria-label={label} type={inputType} inputMode="numeric" min={minimum} max={maximum} step={1} required value={raw.elapsed} aria-invalid={!!error} aria-describedby={id} onFocus={onFocus} onChange={e=>elapsed(e.target.value)}/></label><output>{raw.years&&raw.months?`${raw.years} 歲 ${raw.months} 月`:'尚無有效年齡定位'}</output><details><summary>按年齡設定</summary><div className="ageInputs"><label>{ageLabel}<input inputMode="numeric" aria-label={ageLabel} value={raw.years} onChange={e=>age(e.target.value,raw.months)}/></label><label>年齡內月份（0–11）<input inputMode="numeric" value={raw.months} onChange={e=>age(raw.years,e.target.value)}/></label></div></details><small id={id} className={error?'warning':'muted'}>{error||`第 ${minimum}–${maximum} 月；起點 ${startAge} 歲，事件順序與鎖定不變。`}</small></div>;
}
