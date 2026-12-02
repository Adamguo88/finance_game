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
  const controls=()=>Array.from(element?.querySelectorAll<HTMLElement>('input,button,select,[tabindex="0"]')??[]).filter(control=>!control.hasAttribute('disabled')&&!control.matches(':disabled'));
  controls()[0]?.focus();
  function keyboard(event:KeyboardEvent){
   if(event.key==='Escape'){event.preventDefault();closeRef.current();}
   if(event.key==='Tab'){
    const list=controls(),first=list[0],last=list.at(-1);
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
   }
  }
  element?.addEventListener('keydown',keyboard);
  return()=>{
   element?.removeEventListener('keydown',keyboard);
   // Chrome may clear activeElement as soon as the opener becomes inert. Restore only after
   // React removes inert, and never steal focus from a newer modal.
   requestAnimationFrame(()=>{
    if(previous?.isConnected&&!previous.closest('[inert]')&&!document.querySelector('[aria-modal="true"]'))previous.focus();
   });
  };
 },[open,returnFocus]);
 return ref;
}
