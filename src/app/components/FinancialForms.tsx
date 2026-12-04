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
