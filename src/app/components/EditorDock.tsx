'use client';
import {createContext,useContext,useState,type ReactNode} from 'react';
const WidthContext=createContext<{expanded:boolean;toggle:()=>void}|null>(null);
/** One visual decision surface; existing validated editors retain their own sessions. */
export function EditorDock({children}:{children:ReactNode}){
 const [expanded,setExpanded]=useState(false);
 return <WidthContext.Provider value={{expanded,toggle:()=>setExpanded(v=>!v)}}><div className={'eventDock'+(expanded?' isExpanded':'')} aria-label="卡牌決策區">{children}</div></WidthContext.Provider>;
}
export function EditorWidthControl(){const width=useContext(WidthContext);return width?<button type="button" className="editorWidthControl" aria-expanded={width.expanded} onClick={width.toggle}>{width.expanded?'收合設定':'展開設定與明細'}</button>:null;}
