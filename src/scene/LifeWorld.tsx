'use client';
import {defaultAvatar,type AvatarPresentation} from '@/domain/avatar-metadata';
import {avatarModelKey,stageForAge,stageLabels} from './model-catalog';
import {useId} from 'react';
import {useWorldRenderer} from './use-world-renderer';
import type {MotionCue} from '../presentation/motion';
import type {Snapshot} from '@/domain/model';
import {mapSnapshot} from './mapper';
import {AvatarModel,BenchModel,FinanceModel,HomeModel,OfficeModel,TreeModel,worldPalette as c} from './models';
export type WorldArea='home'|'work'|'finance'|'park'|'family'|'education'|'garage'|'medical'|'investment';
const areas=[{id:'investment',label:'投資與環境區',x:77,y:24},{id:'medical',label:'醫療與保障區',x:82,y:49},{id:'garage',label:'車庫',x:18,y:58},{id:'education',label:'扶養與教育區',x:42,y:86},{id:'family',label:'家庭區',x:63,y:47},{id:'home',label:'住宅區',x:70,y:66},{id:'work',label:'工作區',x:35,y:40},{id:'finance',label:'財務小屋',x:25,y:75},{id:'park',label:'休憩公園',x:58,y:87}] as const;
export function LifeWorld({snapshot,onInspect,cue,appearance=defaultAvatar,age=26}:{snapshot:Snapshot;appearance?:AvatarPresentation;age?:number;cue?:MotionCue;onInspect?:(area:WorldArea)=>void}){
 const s=mapSnapshot(snapshot),uid=useId(),sky=uid+'-sky',activeMembers=Object.entries(snapshot.members).filter(([,m])=>m.active),plans=Object.values(snapshot.familyPlans),activePlans=plans.filter(p=>p.active),currentCost=plans.reduce((n,p)=>n+p.monthCost,0),vehicles=Object.values(snapshot.items.assets).filter(x=>x.kind==='vehicle'&&x.active);
 const rendering=useWorldRenderer({owned:snapshot.ownsHome,employed:snapshot.employed,mortgage:s.hasMortgage,gap:s.warning,avatar:avatarModelKey(appearance,age,!snapshot.employed)},cue);
 return <div className="lifeWorld" data-avatar={avatarModelKey(appearance,age,!snapshot.employed)} data-age={age} data-renderer={rendering.state} data-home={snapshot.ownsHome?'owned':'rented'} data-work={snapshot.employed?'active':'resting'}>
 {rendering.state==='loading'&&<span className="worldLoading">場景載入中 · 可先使用靜態世界</span>}
 <span className="housingCount" aria-label="住宅持有數">持有 {Object.values(snapshot.items.assets).filter(a=>a.active&&a.kind==='property').length} 間住宅 · 群組示意</span>
 <div ref={rendering.host} className="worldCanvas" aria-hidden="true"/>
 <svg viewBox="0 0 1000 500" role="img" aria-label={`${s.home}，${s.work}${s.hasMortgage?'，房貸還款中':''}${s.warning?'，現金不足':''}`}>
 <defs><radialGradient id={sky}><stop stopColor="#e2ead5"/><stop offset="1" stopColor="#f4f3e8" stopOpacity="0"/></radialGradient></defs>
 <ellipse cx="505" cy="284" rx="475" ry="246" fill={`url(#${sky})`}/><ellipse cx="502" cy="433" rx="350" ry="45" fill="#4c674b15"/>
 <g aria-hidden="true"><path d="M95 274L505 70L912 275L505 476Z" fill={c.grass}/><path d="M95 274L505 476V493L95 292Z" fill="#9db28a"/><path d="M505 476L912 275V292L505 493Z" fill="#88a478"/>
 <path d="M95 274L505 70L505 270Z" fill={c.grassLight}/><path d="M505 70L912 275L505 270Z" fill="#c5d3ab"/><path d="M505 270L912 275L505 476Z" fill={c.grassShade}/><path d="M95 274L505 270L505 476Z" fill="#d2debb"/>
 <path d="M360 202L680 362M265 354L651 161" fill="none" stroke="#b8c7a5" strokeWidth="31" strokeLinejoin="round"/><path d="M360 198L680 358M265 350L651 157" fill="none" stroke={c.path} strokeWidth="22" strokeLinejoin="round"/>
 <path d="M261 353L346 396L392 372" stroke="#dcd9bc" strokeWidth="12" fill="none"/>
 <TreeModel x={560} y={142} scale={.7}/><TreeModel x={630} y={171} scale={.55}/><TreeModel x={200} y={291} scale={.7}/><TreeModel x={779} y={318} scale={.7}/><TreeModel x={818} y={295} scale={.5}/>
 <g transform="translate(365 231)"><OfficeModel employed={snapshot.employed}/></g><g transform="translate(675 323)"><HomeModel owned={snapshot.ownsHome} mortgage={s.hasMortgage}/></g>
 <g transform="translate(315 358)"><FinanceModel attention={s.warning}/></g>
 <g transform="translate(544 404)"><BenchModel/></g><TreeModel x={617} y={420} scale={.65}/><TreeModel x={470} y={421} scale={.48}/>
 <g transform={snapshot.employed?'translate(515 287) scale(.82)':'translate(544 404) scale(.82)'}><AvatarModel resting={!snapshot.employed} hair={appearance.hair} clothing={appearance.clothing} stage={stageForAge(age)}/></g>
 <g fill="#e0d2a0"><path d="M216 317l10-5l11 5l-11 6Z"/><path d="M720 347l10-5l10 5l-10 5Z"/><path d="M422 382l9-4l9 4l-9 5Z"/></g>
 <g transform="translate(465 178)"><path d="M0 0V-33" stroke="#a38e6d" strokeWidth="3"/><path d="M0-33L29-22L0-12Z" fill="#e3bd75"/></g>
 </g>
 {!onInspect&&<g className="worldStaticLabels" fontSize="13" fill="#42604e" textAnchor="middle"><text x="365" y="301">{s.work}</text><text x="688" y="394">{s.home}</text></g>}
 </svg>
 <div className="familyWorldLayer" role="img" aria-label={'家庭區：'+(activeMembers.map(([,m])=>m.name).join('、')||'未設定有效成員')} data-active-members={activeMembers.length}>
 <svg viewBox="0 0 1000 500" aria-hidden="true"><g transform="translate(625 172)"><ellipse cx="0" cy="10" rx="65" ry="30" fill="#b4c6a1"/><path d="M-35 1L0-17L35 1L0 19Z" fill="#e9d7ad" stroke="#b6a27c"/>{activeMembers.map(([id,m],i)=><g key={id} transform={`translate(${(i%5)*17-34} ${Math.floor(i/5)*19-40})`}><circle cy="-6" r="5" fill="#dbbb99"/><path d="M-6 7Q-6-1 0-1Q6-1 6 7Z" fill={m.relation==='other'?'#c5aa83':'#6d907c'}/></g>)}<text y="57" textAnchor="middle" fontSize="12" fill="#42604e">{activeMembers.length?`家庭 · ${activeMembers.length} 位有效成員`:'家庭未指定'}</text></g></svg>
 </div>
 <div className="educationWorldLayer" role="img" aria-label={`扶養與教育區：${activePlans.length} 份有效計畫，本月費用 ${currentCost/100} 元`} data-active-plans={activePlans.length} data-month-cost={currentCost}>
 <svg viewBox="0 0 1000 500" aria-hidden="true"><g transform="translate(420 355)"><ellipse cy="12" rx="46" ry="19" fill="#b8c6a8"/><path d="M-30-12L0-20L30-12V12L0 4L-30 12Z" fill={activePlans.length?'#f8edce':'#e6e6d9'} stroke="#a89673" strokeWidth="2"/><path d="M0-20V4M-22-5L-6-9M6-9L22-5" stroke="#a89673" fill="none"/>{activePlans.length>0&&<circle cx="30" cy="-15" r="12" fill="#6d907c"/>}{activePlans.length>0&&<text x="30" y="-11" textAnchor="middle" fill="#fff" fontSize="12">{activePlans.length}</text>}</g></svg>
 </div>
 <div className="garageWorldLayer" role="img" aria-label={`車庫：${vehicles.length} 輛已設定持有車輛`} data-vehicles={vehicles.length}><svg viewBox="0 0 1000 500" aria-hidden="true"><g transform="translate(225 249)"><ellipse cy="16" rx="48" ry="18" fill="#adc1a0"/>{vehicles.length?<><path d="M-36-4L-5-20L34-2L34 13L4 29L-36 10Z" fill="#719799"/><path d="M-22-10L-6-29L15-20L27-7L4 5Z" fill="#d9e5df"/><path d="M-36 10L4 29L34 13" fill="none" stroke="#537575" strokeWidth="3"/><circle cx="-24" cy="12" r="7" fill="#52605a"/><circle cx="22" cy="20" r="7" fill="#52605a"/><circle cx="34" cy="-24" r="12" fill="#668b72"/><text x="34" y="-20" textAnchor="middle" fill="#fff" fontSize="12">{vehicles.length}</text></>:<><path d="M-32-3L0-19L32-3L0 14Z" fill="none" stroke="#a2af97" strokeDasharray="5 4"/><text y="3" textAnchor="middle" fill="#688369" fontSize="16">P</text></>}</g></svg></div>
 <div className="medicalWorldLayer" role="img" aria-label={'醫療與保障區：有效保障'+Object.values(snapshot.insurance.policies).filter(p=>p.active).length+'份，已發生損失'+Object.keys(snapshot.insurance.losses).length+'筆'}><svg viewBox="0 0 1000 500" aria-hidden="true"><g transform="translate(820 290)"><path d="M-40-20L0-40L40-20L40 15L0 35L-40 15Z" fill="#d5dfd2"/><path d="M0 0L40-20L40 15L0 35Z" fill="#a4bdb1"/><path d="M-40-20L0-40L40-20L0 0Z" fill="#faf7ec"/><path d="M-6-28H6V-20H14V-8H6V0H-6V-8H-14V-20H-6Z" fill="#70948a"/></g></svg></div>
 <div className="investmentWorldLayer" role="img" aria-label={`投資與環境區：${Object.values(snapshot.items.assets).filter(x=>x.kind==='investment'&&x.active).length} 個投資來源，${Object.values(snapshot.assumptions).filter(x=>x.active).length} 份有效假設`}><svg viewBox="0 0 1000 500" aria-hidden="true"><g transform="translate(752 157)"><path d="M-38 0L0-20L38 0V28L0 48L-38 28Z" fill="#c4d2b5"/><path d="M0 20L38 0V28L0 48Z" fill="#8da89a"/><path d="M-38 0L0-20L38 0L0 20Z" fill="#e9dfb7"/><path d="M-24-4V-22H-14V1M-5-12V-37H5V-7M14-20V-49H24V-15" fill="#76958a"/></g></svg></div>
 {!onInspect&&<div className="worldLegend">{s.work} · {s.home}</div>}
 <p className="worldAvatarLabel">{appearance.hair==='short'?'短髮':'長髮'} · {appearance.clothing==='forest'?'森林綠':appearance.clothing==='ocean'?'海洋藍':'陶土紅'} · {stageLabels[stageForAge(age)]}（{age} 歲）</p>
 {onInspect&&areas.map(area=><button key={area.id} className={'worldHotspot '+(area.id==='finance'&&s.warning?'attention':'')} style={{left:area.x+'%',top:area.y+'%'}} onClick={()=>onInspect(area.id)} aria-label={area.label+'：'+(area.id==='home'?s.home:area.id==='work'?s.work:area.id==='finance'?(s.warning?'現金缺口':'資產與負債'):area.id==='family'?'成員與家庭收支':area.id==='education'?'分段計畫與實際成本':area.id==='garage'?'車輛與逐筆貸款':area.id==='investment'?'投資價值與明確假設':area.id==='medical'?'保障、明確損失與實際給付':'休憩與選擇')}><span aria-hidden="true">{area.id==='home'?'⌂':area.id==='work'?'▥':area.id==='finance'?'◈':'♧'}</span>{area.label}</button>)}
 </div>;
}
