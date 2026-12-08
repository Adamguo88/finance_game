'use client';
import {EditorDock} from './components/EditorDock';
import {sourceNames as names} from './source-names';
import {RecurringEventEditor} from './components/RecurringEventEditor';
import {RecurringWorkspace} from './components/RecurringWorkspace';
import {createRecurringDraft,isRecurringEvent,recurringEventTypes,type RecurringEvent} from './recurring-form';
import {validateNewCardMonth} from './timeline-drop';
import {EventArrival} from './components/EventArrival';
import {eventArrivals,eventsAtMonth,hasEventsAtMonth,type EventArrival as Arrival} from '@/presentation/event-arrival';
import {useEffect,useMemo,useRef,useState} from 'react';
import {initialProject,isFinancialEvent,type FinancialEvent,type LifeEvent,type Project} from '@/domain/model';
import {parseProject} from '@/domain/project';
import {simulate,orderEvents} from '@/domain/engine';
import {forkScenario} from '@/domain/scenarios';
import {CardHand} from './components/CardHand';
import {LifeWorld,type WorldArea} from '@/scene/LifeWorld';
import {usePresentation} from '@/presentation/use-presentation';
import {blankSetupDraft,hasSetupDraft} from './setup-draft';
import {Welcome,LifeSetup} from './components/Journey';
import {InvestmentEventEditor} from './components/InvestmentEventEditor';
import {InvestmentWorkspace} from './components/InvestmentWorkspace';
import {createInvestmentDraft,investmentEventTypes} from './investment-form';
import {isInvestmentEvent,type InvestmentEvent} from '@/domain/model';
import {InsuranceEventEditor} from './components/InsuranceEventEditor';
import {InsuranceWorkspace} from './components/InsuranceWorkspace';
import {createInsuranceDraft,insuranceEventTypes} from './insurance-form';
import {isInsuranceEvent,type InsuranceEvent} from '@/domain/model';
import {CareerEventEditor} from './components/CareerEventEditor';
import {CareerWorkspace} from './components/CareerWorkspace';
import {createCareerDraft,careerEventTypes} from './career-form';
import {isCareerEvent,type CareerEvent} from '@/domain/model';
import {TransportEventEditor} from './components/TransportEventEditor';
import {GarageWorkspace} from './components/GarageWorkspace';
import {createTransportDraft,transportEventTypes} from './transport-form';
import {isTransportEvent,type TransportEvent} from '@/domain/model';
import {FamilyPlanEditor} from './components/FamilyPlanEditor';
import {createPlanDraft,isPlanCard} from './family-plan-form';
import {FamilyEventEditor} from './components/FamilyEventEditor';
import {createFamilyEventDraft,isFamilyCard,type FamilyCard} from './family-event-form';
import type {EventType} from './events/catalog';
import {FamilyWorkspace} from './components/FamilyWorkspace';
import {ProfileEditor} from './components/ProfileEditor';
import {EventEditor} from './components/EventEditor';
import {EventLibrary} from './components/EventLibrary';
import {EventTimeline} from './components/EventTimeline';
import {WorldInspector} from './components/WorldInspector';
import {GapDecision} from './components/GapDecision';
import {gapArrival} from '@/domain/gap-decision';
import {CashGapChoices} from './components/CashGapChoices';
import {LifeMemoir} from './components/LifeMemoir';
import {AppearanceEditor} from './components/AppearanceEditor';
import {CustomCardManager} from './components/CustomCardManager';
import {CustomCardPlay} from './components/CustomCardPlay';
import {HousingWorkspace} from './components/HousingWorkspace';
import {GuildMission} from './components/GuildMission';
import {GoalsPanel} from './components/GoalsPanel';
import {BranchManager} from './components/BranchManager';
import {PastDecision} from './components/PastDecision';
import {BaselinePanel} from './components/BaselinePanel';
import {createSessionGame,replaceSimulationProject,reviseBaseline,simulationSource,type SessionGame,type BaselineBasis} from '@/domain/session-game';
import {useModalFocus} from './components/FinancialForms';
import {createEventDraft,eventNames,financialEventTypes} from './event-form';
import type {GapBranchPreview} from './gap-plan';
import {formatCents as money} from './money';
import {userMessage} from './messages';
type Row=ReturnType<typeof simulate>[number];
const groupLabels={incomes:'收入來源',expenses:'支出項目',assets:'持有資產',liabilities:'負債餘額'};
const flowLabels={income:'收入',expense:'支出',interest:'利息',principalDraw:'借入本金',principalRepay:'償還本金',assetPurchase:'購買資產',assetSale:'出售資產',investmentTransfer:'投資轉換',fee:'費用',claim:'理賠'};
function Totals({row}:{row:Row}){return <><div className="metrics">{[['可動用現金',row.cash],['資產',row.assets],['負債',row.debt],['淨資產',row.netWorth],['本月現金變化',row.cashFlow]].map(([label,value])=><div key={label}><small>{label}</small><strong className={Number(value)<0?'negative':''}>{money(Number(value))}</strong></div>)}</div><div className="ledger"><span data-testid="itemized-income">本月收入 {money(row.income)}</span><span>本月支出 {money(row.expenses)}</span><span>貸款本息 {money(row.payment)}</span><span>其中利息 {money(row.interest)}</span></div></>;}

export default function Studio(){
 const [game,setGame]=useState(()=>createSessionGame(initialProject,'initial-session'));
 const project=game.project;
 const [goalsOpen,setGoalsOpen]=useState(false),[focusedGoalId,setFocusedGoalId]=useState<string|null>(null);
 const focusedGoal=game.goals.find(goal=>goal.id===focusedGoalId)??game.goals[0];
 const [baselineOpen,setBaselineOpen]=useState(false),[branchesOpen,setBranchesOpen]=useState(false),[past,setPast]=useState<{base:SessionGame;event:LifeEvent;draft:LifeEvent;forkMonth:number;removing:boolean}|null>(null);
 const [active,setActive]=useState(initialProject.scenarios[0].id),[selected,setSelected]=useState<string[]>([initialProject.scenarios[0].id]);
 const [screen,setScreen]=useState<'welcome'|'setup'|'studio'>('welcome'),[mode,setMode]=useState<'編輯'|'體驗'|'平行人生'>('體驗'),[month,setMonth]=useState(0),[playing,setPlaying]=useState(false),[speed,setSpeed]=useState(1);
 const [message,setMessage]=useState(''),[epoch,setEpoch]=useState(0),[hasWork,setHasWork]=useState(false);
 const [customManager,setCustomManager]=useState(false),[customPlay,setCustomPlay]=useState<{id:string;fromManager:boolean}|null>(null);
 const [housing,setHousing]=useState(false);
 const [recurring,setRecurring]=useState(false);
 const [family,setFamily]=useState(false),[garage,setGarage]=useState(false),[career,setCareer]=useState(false),[insurance,setInsurance]=useState(false),[investment,setInvestment]=useState(false);
 const [profileEditor,setProfileEditor]=useState(false),[appearanceEditor,setAppearanceEditor]=useState(false),[editor,setEditor]=useState<{event:LifeEvent;isNew:boolean;removing:boolean}|null>(null);
 const [library,setLibrary]=useState(false),[category,setCategory]=useState('全部'),[inspecting,setInspecting]=useState<WorldArea|null>(null),[memoir,setMemoir]=useState(false),[gapChoices,setGapChoices]=useState(false),[branchName,setBranchName]=useState('另一種可能');
 const [gapPlan,setGapPlan]=useState(false);
 const [setupDraft,setSetupDraft]=useState(blankSetupDraft),[replacement,setReplacement]=useState<{project:Project;from:string;setup:boolean;returnFocus:HTMLElement|null}|null>(null);
 const [libraryQuery,setLibraryQuery]=useState(''),[librarySelection,setLibrarySelection]=useState<string|null>(null);
 const [arrival,setArrival]=useState<{project:Project;scope:string;month:number;groups:Arrival[]}|null>(null);
 const opener=useRef<HTMLElement|null>(null),root=useRef<HTMLElement>(null);
 const scenario=project.scenarios.find(s=>s.id===active)??project.scenarios[0];
 const shown=useMemo(()=>mode==='平行人生'?project.scenarios.filter(s=>selected.includes(s.id)):[scenario],[mode,project,selected,scenario]);
 const currentRows=useMemo(()=>simulate(scenario),[scenario]);
 // The current life shares its derived rows with the world; other lives still use the same engine.
 const views=useMemo(()=>shown.map(s=>({scenario:s,rows:s===scenario?currentRows:simulate(s)})),[shown,scenario,currentRows]);
 const horizon=shown.length?Math.min(...shown.map(s=>(90-s.profile.age)*12)):currentRows.length-1,at=Math.min(month,horizon),current=currentRows[Math.min(at,currentRows.length-1)];
 const origin=useMemo(()=>simulationSource(game,scenario.id),[game,scenario.id]);
 const labels=useMemo(()=>names(scenario),[scenario]),events=useMemo(()=>orderEvents(scenario.events),[scenario]);
 const arrivalScope=epoch+':'+screen+':'+mode+':'+active+':'+selected.join(',');
 const arrivalGroups=useMemo(()=>arrival?.project===project&&arrival.scope===arrivalScope&&arrival.month===at?arrival.groups:[],[arrival,project,arrivalScope,at]);
 const modal=customManager||!!customPlay||housing||goalsOpen||branchesOpen||!!past||baselineOpen||arrivalGroups.length>0||recurring||gapPlan||investment||insurance||career||garage||family||profileEditor||appearanceEditor||!!editor||library||!!inspecting||memoir||gapChoices;
 const presentation=usePresentation({scope:epoch+':'+screen+':'+mode+':'+active+':'+selected.join(','),month:at,playing:playing&&!modal&&screen==='studio',speed,reduced:false},shown,setPlaying,epoch,arrivalGroups);
 useEffect(()=>{if(!playing||modal||screen!=='studio')return;const timer=setInterval(()=>{const next=Math.min(at+1,horizon),arrival=views.find(v=>gapArrival(v.rows,at,next)!==null);setMonth(next);if(arrival){setPlaying(false);setActive(arrival.scenario.id);opener.current=document.activeElement instanceof HTMLElement?document.activeElement:null;setGapChoices(true);}else{const frame={scope:arrivalScope,month:at,playing:true,speed,reduced:false},groups=eventArrivals(frame,{...frame,month:next},views);if(groups.length){setPlaying(false);opener.current=next>=horizon?document.querySelector<HTMLElement>('.playbackBar button'):document.querySelector<HTMLElement>('[aria-label="播放人生"],[aria-label="暫停人生"]');setArrival({project,scope:arrivalScope,month:next,groups});}}},1000/speed);return()=>clearInterval(timer);},[playing,modal,screen,horizon,speed,at,views,arrivalScope,project]);
 useEffect(()=>{if(month>=horizon)setPlaying(false);setMonth(m=>Math.min(m,horizon));},[month,horizon]);
 function begin(){setArrival(null);setPlaying(false);opener.current=document.activeElement instanceof HTMLElement?document.activeElement:null;}
 function advanceGuildMonth(){
  if(at>=horizon)return;
  begin();
  const next=at+1;
  const gap=views.find(v=>gapArrival(v.rows,at,next)!==null);
  setMonth(next);
  if(gap){setActive(gap.scenario.id);setGapChoices(true);return;}
  const groups=eventsAtMonth(next,views);
  if(groups.length)setArrival({project,scope:arrivalScope,month:next,groups});
  const nextRow=currentRows[next];
  setMessage(`已進入第 ${next} 月。本月現金變化 ${money(nextRow.cashFlow)}；可動用現金 ${money(nextRow.cash)}。`);
 }
 function closeModals(){setCustomManager(false);setCustomPlay(null);setHousing(false);setGoalsOpen(false);setBranchesOpen(false);setPast(null);setBaselineOpen(false);setRecurring(false);setArrival(null);setGapPlan(false);setInvestment(false);setInsurance(false);setCareer(false);setGarage(false);setFamily(false);setEditor(null);setLibrary(false);setInspecting(null);setMemoir(false);setGapChoices(false);setProfileEditor(false);setAppearanceEditor(false);}
 function requestOpen(p:Project,from:string,setup=false){begin();if(hasWork){setReplacement({project:p,from,setup,returnFocus:document.activeElement instanceof HTMLElement?document.activeElement:null});return;}if(setup)setSetupDraft(blankSetupDraft());open(p);}
 function open(p:Project){setPlaying(false);setFocusedGoalId(null);closeModals();setGame(createSessionGame(p,crypto.randomUUID()));setActive(p.scenarios[0].id);setSelected(p.scenarios.slice(0,2).map(s=>s.id));setMonth(0);setEpoch(x=>x+1);setHasWork(true);setScreen('studio');requestAnimationFrame(()=>root.current?.focus());setMessage('本局已開始。進度只保留在本次頁面，重新整理或關閉即結束。');}
 function apply(next:Project){const changed=JSON.stringify(next)!==JSON.stringify(project);setGame(replaceSimulationProject(game,next));closeModals();setMessage(changed?'選擇已套用至本局人生。可推進時間，觀察財務與生活變化。':'參數未改變，保留目前人生。');}
 function applyBaseline(basis:BaselineBasis,next:Project){setGame(reviseBaseline(game,basis,next));setMessage('本局起點已修訂；既有人生與分支保持原來的條件。');}
 function startSimulation(base:SessionGame,next:SessionGame,id:string){if(base!==game)throw Error('預覽已過期，請重新設定');setGame(next);closeModals();setActive(id);setSelected([scenario.id,id]);setMonth(0);setMode('體驗');setMessage('已從本局起點建立獨立人生，原人生與事件保持不變。');}
 function edit(event:LifeEvent,isNew=false,removing=false,pastConfirmed=false){const original=scenario.events.find(e=>e.id===event.id)??event;if(!isNew&&!pastConfirmed&&original.month<=at&&original.month>(scenario.forkMonth??0)){begin();setPast({base:game,event:structuredClone(original),draft:structuredClone(event),forkMonth:Math.min(original.month,event.month)-1,removing});return;}if(!isFinancialEvent(event)&&!isFamilyCard(event)&&!isPlanCard(event)&&!isTransportEvent(event)&&!isCareerEvent(event)&&!isInsuranceEvent(event)&&!isInvestmentEvent(event)&&!isRecurringEvent(event)){setMessage('此事件目前僅支援檢視，尚未提供編輯表單。');return;}if(!library&&!housing&&!garage&&!career&&!insurance&&!investment&&!recurring)begin();else setPlaying(false);setHousing(false);setRecurring(false);setInvestment(false);setInsurance(false);setCareer(false);setGarage(false);setLibrary(false);setEditor({event:structuredClone(event),isNew,removing});}
 function add(type:EventType,target?:string,scheduledMonth?:number){if(library)setLibrarySelection(type);try{if(scheduledMonth!==undefined)validateNewCardMonth(scenario,scheduledMonth);const draftAt=scheduledMonth===undefined?at:scheduledMonth-1;const id=()=>crypto.randomUUID();if((recurringEventTypes as readonly string[]).includes(type)){const draft=createRecurringDraft(type as RecurringEvent['type'],scenario,draftAt,id);if(target){if(draft.type==='recurringEnd')draft.planId=target;else if(draft.type==='recurringInvestment')draft.assetId=target;}edit(draft,true);return;}if((investmentEventTypes as readonly string[]).includes(type)){const draft=createInvestmentDraft(type as InvestmentEvent['type'],scenario,draftAt,id);if(target){if(draft.type==='loanRateChange')draft.liabilityId=target;else if(draft.type==='assumptionEnd')draft.assumptionEventId=target;else if('assetId' in draft&&draft.type!=='investmentStart')draft.assetId=target;}edit(draft,true);return;}if((insuranceEventTypes as readonly string[]).includes(type)){const draft=createInsuranceDraft(type as InsuranceEvent['type'],scenario,draftAt,id);if(target){if(draft.type==='medicalLoss'||draft.type==='policyEnd')draft.policyId=target;else if(draft.type==='claimPayment')draft.lossId=target;}edit(draft,true);return;}if((careerEventTypes as readonly string[]).includes(type)){edit(createCareerDraft(type as CareerEvent['type'],scenario,draftAt,id),true);return;}if((transportEventTypes as readonly string[]).includes(type)){const draft=createTransportDraft(type as TransportEvent['type'],scenario,draftAt,id);if(target){if(draft.type==='sellAsset')draft.assetId=target;else if(draft.type==='loanPayoff'||draft.type==='loanPrepay'||draft.type==='refinance')draft.liabilityId=target;}edit(draft,true);return;}edit((financialEventTypes as readonly string[]).includes(type)?createEventDraft(type as FinancialEvent['type'],scenario,draftAt,id):type==='familyCostPlan'||type==='familyPlanEnd'?createPlanDraft(type,scenario,draftAt,id):createFamilyEventDraft(type as FamilyCard['type'],scenario,draftAt,id),true);}catch(e){setMessage(userMessage(e));}}
 function applyManaged(base:SessionGame,next:SessionGame,id:string){if(base!==game)throw Error('預覽已過期，請重新設定');setGame(next);closeModals();setActive(id);const ids=new Set(next.project.scenarios.map(s=>s.id));setSelected(xs=>{const retained=xs.filter(x=>ids.has(x));return retained.includes(id)?retained:[...retained,id];});setMessage('人生管理已套用至本局；本局起點與其他保留的人生不變。');}
 function branchPast(){if(!past||past.base!==game)throw Error('預覽已過期，請重新開啟');const id=crypto.randomUUID(),next=forkScenario(project,{scenarioId:scenario.id,revision:scenario.revision},id,scenario.name.slice(0,65)+'的另一條路',past.forkMonth);setGame(replaceSimulationProject(game,next));closeModals();setActive(id);setSelected([scenario.id,id]);setMonth(past.forkMonth);setMode('編輯');setEditor({event:structuredClone(past.draft),isNew:false,removing:past.removing});setMessage('事件前分支已建立，原人生不變；取消事件編輯仍保留此分支。');}
 function branch(){begin();try{const id=crypto.randomUUID(),next=forkScenario(project,{scenarioId:scenario.id,revision:scenario.revision},id,branchName,at);apply(next);setActive(id);setSelected([scenario.id,id]);setMode('平行人生');setMessage('本局分支已建立；分支點以前的參數與事件已鎖定。');}catch(e){setMessage('分支未建立：'+userMessage(e));}}
 function move(id:string,month:number){begin();const target=scenario.events.find(e=>e.id===id);if(target)edit({...target,month});}
 function confirmGap(p:GapBranchPreview){if(p.base!==project){setMessage('預覽已過期，請重新開啟。');return;}apply(p.project);setActive(p.branchId);setSelected([p.sourceId,p.branchId]);setMode('編輯');setMonth(p.forkMonth);setLibraryQuery('');setCategory('全部');setLibrary(true);setMessage('分支已建立。請選事件並預覽影響。');}
 function inspect(area:WorldArea){begin();if(area==='home')setHousing(true);else if(area==='investment')setInvestment(true);else if(area==='family'||area==='education')setFamily(true);else if(area==='garage')setGarage(true);else if(area==='park')setCareer(true);else if(area==='medical')setInsurance(true);else setInspecting(area);}
 function configure(){const area=inspecting;setInspecting(null);setMode('編輯');if(area==='finance'){if(scenario.parentId){setMessage('分支保留初始資料，請先選擇原始人生。');return;}setProfileEditor(true);}else{setCategory(area==='home'?'住宅':'職涯');setLibrary(true);}}
 const replacementDialog=replacement&&<ReplaceWorkspace returnFocus={replacement.returnFocus} from={replacement.from} onClose={()=>setReplacement(null)} onConfirm={()=>{if(replacement.setup)setSetupDraft(blankSetupDraft());open(replacement.project);setReplacement(null);}}/>;
 const summary=<LifeWorld snapshot={current} appearance={scenario.presentation} age={scenario.profile.age+Math.floor(at/12)}/>;
 if(screen==='welcome')return <><div inert={!!replacement}><Welcome world={summary} message={message} canResume={hasWork} onResume={()=>{setScreen('studio');requestAnimationFrame(()=>root.current?.focus());}} onNew={()=>setScreen('setup')} hasDraft={hasSetupDraft(setupDraft)} onExample={()=>{const example=structuredClone(initialProject);example.scenarios[0].name='範例人生（示範資料）';requestOpen(parseProject(example),'探索範例人生');}}/></div>{replacementDialog}</>;
 if(screen==='setup')return <><div inert={!!replacement}><LifeSetup draft={setupDraft} setDraft={setSetupDraft} onComplete={p=>requestOpen(p,'新建人生',true)} onCancel={()=>setScreen('welcome')} world={(s,a,age)=><LifeWorld snapshot={s} appearance={a} age={age}/>}/></div>{replacementDialog}</>;
 return <main ref={root} tabIndex={-1} className="studio unifiedStudio guildStudio" aria-label="人生工作室" data-workspace-focus><div className="studioBody" inert={modal}>
 <header><div className="brand">財富旅團<span>LIFE STUDIO · 人生沒有唯一的劇本</span></div><span className="workspaceState">本局限定 · 重整即結束</span><div className="actions"><button onClick={()=>{begin();setScreen('welcome');}}>首頁</button><button onClick={()=>{begin();setBaselineOpen(true);}}>本局起點</button><button onClick={()=>{begin();setBranchesOpen(true);}}>人生分支</button><button onClick={()=>{begin();setGoalsOpen(true);}}>目標與比較</button><button onClick={()=>{begin();setCustomManager(true);}}>自訂卡牌</button><button disabled={!game.undoTargets[scenario.id]?.length} onClick={()=>{begin();setBranchesOpen(true);}}>撤銷修改</button><button onClick={()=>{begin();setMemoir(true);}}>人生回憶錄</button><button onClick={()=>{begin();setFamily(true);}}>家庭與教育</button><button onClick={()=>{begin();setGarage(true);}}>車庫與貸款</button><button onClick={()=>{begin();setCareer(true);}}>退休與再就業</button><button onClick={()=>{begin();setInsurance(true);}}>醫療與保障</button><button onClick={()=>{begin();setInvestment(true);}}>投資與環境</button><button onClick={()=>{begin();setRecurring(true);}}>週期計畫</button></div></header>
 <div className="intro"><div><small>THE WEALTH GUILD</small><h1>你的人生牌桌</h1><p>目標由你決定。先看牌的後果，再推進一個月。</p></div><div className="age"><strong>{scenario.profile.age+Math.floor(at/12)}</strong> 歲 <small>第 {at} 月</small></div></div>
 <nav aria-label="人生模式">{(['編輯','體驗','平行人生'] as const).map(m=><button key={m} className={mode===m?'selected':''} aria-pressed={mode===m} onClick={()=>{setMode(m);setPlaying(false);}}>{m}</button>)}</nav>
 <p className="studioNotice" role="status" aria-label="操作回饋">{message}</p>
 {mode!=='平行人生'&&<GuildMission goals={game.goals} activeGoal={focusedGoal} rows={currentRows} month={at} onChoose={setFocusedGoalId} onManage={()=>{begin();setGoalsOpen(true);}}/>}
 <section className="resourceHud" aria-label="本局財務資源"><div><small>人生時間</small><strong>{scenario.profile.age+Math.floor(at/12)} 歲 · 第 {at} 月</strong></div><Totals row={current}/><p className={current.gap?'negative':'muted'}>{current.gap?'⚠ 現金不足，請檢視缺口選擇':'依目前假設推演 · 事件由你決定'}</p></section>
 <div className="studioGrid">
 {mode!=='平行人生'&&<CardHand key={epoch+':'+scenario.id} scenario={scenario} month={at} focusMetric={mode==='體驗'?focusedGoal?.metric:undefined} onChoose={type=>add(type)} onStart={begin} customCards={game.customCards} onCustomChoose={id=>{setCustomPlay({id,fromManager:false});}} onManageCustom={()=>setCustomManager(true)}/>}
 <aside className="studioSidebar"><label>目前人生<select aria-label="目前人生" value={scenario.id} onChange={e=>{begin();setActive(e.target.value);}}>{project.scenarios.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label><p className="sourceBadge" aria-label="人生來源">來源：本局起點 R{origin.source.revision} · {origin.latest?'目前起點版本':'較早起點版本'}{origin.changed?' · 模擬初始條件已調整':' · 保留來源初始條件'}</p><p className="muted">{scenario.parentId?'分支點：第 '+scenario.forkMonth+' 月；此前事件已鎖定。':'原始人生 · 每次修改保留完整歷史'}</p>
 <section className="characterPanel" aria-label="角色狀態"><h2>這一刻的你</h2><dl><dt>職涯</dt><dd>{current.career.status==='retired'?'已設定退休':current.career.status==='reemployed'?'已設定再就業':current.employed?'本月有薪資':'未設定職涯狀態'}</dd><dt>住宅</dt><dd>{Object.values(current.items.assets).filter(a=>a.active&&a.kind==='property').length} 間持有住宅</dd><dt>家庭</dt><dd>{Object.values(current.members).filter(m=>m.active).length} 位已設定成員</dd><dt>交通</dt><dd>{Object.values(current.items.assets).filter(a=>a.active&&a.kind==='vehicle').length} 項交通資產</dd><dt>目標</dt><dd>{game.goals.length} 項自訂門檻</dd><dt>保障</dt><dd>{Object.values(current.insurance.policies).filter(p=>p.active).length} 份有效保障</dd></dl></section>
 {mode==='編輯'&&<><h2>編寫你的劇本</h2><button onClick={()=>{begin();setLibrary(true);}}>開啟人生事件庫</button><div className="eventShortcuts">{financialEventTypes.map(type=><button key={type} disabled={scenario.events.length>=100||at>=currentRows.length-1} onClick={()=>add(type)}>{eventNames[type]}</button>)}</div><button disabled={scenario.parentId!==null} onClick={()=>{begin();setProfileEditor(true);}}>編輯初始分項</button><button disabled={scenario.parentId!==null} onClick={()=>{begin();setAppearanceEditor(true);}}>設定角色外觀</button></>}
 <form className="itemizedFork" onSubmit={e=>{e.preventDefault();branch();}}><h3>另一種可能</h3><label>分支名稱<input aria-label="分支名稱" required maxLength={80} value={branchName} onChange={e=>setBranchName(e.target.value)}/></label><button type="submit" disabled={project.scenarios.length>=20||at>=currentRows.length-1||at<(scenario.forkMonth??0)}>從第 {at} 月建立分支</button><p className="muted">保留完整劇本，只修改分支點之後的事件。</p></form>
 {mode==='平行人生'&&<fieldset><legend>選擇比較人生</legend>{project.scenarios.map(s=><label key={s.id}><input type="checkbox" checked={selected.includes(s.id)} onChange={e=>{setPlaying(false);setSelected(xs=>e.target.checked?[...xs,s.id]:xs.filter(id=>id!==s.id));}}/>{s.name}</label>)}</fieldset>}</aside>
 <section className="studioWorld" aria-label={mode==='平行人生'?'平行人生比較':'目前人生世界'}>
  <div className={mode==='平行人生'?'comparisons':'singleWorld'}>{views.map(v=><article key={v.scenario.id}>
   <h2>{v.scenario.name}</h2>
   {mode==='平行人生'&&<p className="sourceBadge">來源：本局起點 R{simulationSource(game,v.scenario.id).source.revision}{simulationSource(game,v.scenario.id).changed?' · 初始條件已調整':''}</p>}
   {mode==='平行人生'&&<p>第 {at} 月 · {v.scenario.profile.age+Math.floor(at/12)} 歲</p>}
   <div className={mode==='平行人生'?'comparisonStage':'worldStage'}><LifeWorld snapshot={v.rows[at]} appearance={v.scenario.presentation} age={v.scenario.profile.age+Math.floor(at/12)} cue={presentation.cue} onInspect={mode==='平行人生'?undefined:inspect}/></div>
   {mode==='平行人生'&&<Totals row={v.rows[at]}/>}
  </article>)}</div>
  {mode==='平行人生'&&<>{!views.length&&<p>請選擇要比較的人生。</p>}<p>共同經過月份；各人生顯示自己的年齡，以最短人生期間為播放上限。不同起點修訂或模擬初始條件會影響結果，不能僅歸因於事件選擇。</p></>}
 </section>
 <aside className="studioFinances" aria-label="目前人生財務"><h2>本月財務明細</h2>{current.gap&&<div role="alert" className="warning">現金缺口 {money(-current.cash)}。系統不會自動借款。<button onClick={()=>{begin();setGapChoices(true);}}>檢視缺口選擇</button></div>}<details><summary>查看財務明細</summary>{Object.entries(groupLabels).map(([group,title])=><section key={group}><h3>{title}</h3><table><thead><tr><th>項目</th><th>金額</th><th>本月現金流</th></tr></thead><tbody>{Object.entries(current.items[group as keyof typeof groupLabels]).map(([id,item])=><tr key={id}><th scope="row">{labels.get(id)??'原有項目'}</th><td>{money(item.value)}</td><td>{money(item.flow)}</td></tr>)}</tbody></table></section>)}</details><details><summary>查看本月資金來源</summary><table><thead><tr><th>項目</th><th>用途</th><th>現金變化</th></tr></thead><tbody>{current.flows.map((f,i)=><tr key={i}><td>{labels.get(f.entityId)??'原有項目'}</td><td>{flowLabels[f.category]}</td><td>{money(f.amount)}</td></tr>)}</tbody></table></details></aside></div>
 <section className="playbackBar" aria-label="人生播放控制"><button disabled={!hasEventsAtMonth(at,views)} onClick={()=>{begin();setArrival({project,scope:arrivalScope,month:at,groups:eventsAtMonth(at,views)});}}>回看本月事件</button><button aria-label={playing?'暫停人生':'播放人生'} disabled={at>=horizon} onClick={()=>{presentation.startAudio();setPlaying(p=>!p);}}>{playing?'暫停':'播放'}</button><button disabled={at===0} onClick={()=>{begin();setMonth(at-1);}}>上一個月</button><button className={mode==='體驗'?'primary':undefined} disabled={at>=horizon} onClick={()=>{if(mode==='體驗'&&focusedGoal)advanceGuildMonth();else{begin();setMonth(at+1);}}}>下一個月</button><label>第 {at} 月<input aria-label="人生時間軸" type="range" min={0} max={horizon} step={1} value={at} onChange={e=>{begin();setMonth(Number(e.target.value));}}/></label><label>播放速度<select aria-label="播放速度" value={speed} onChange={e=>setSpeed(Number(e.target.value))}>{[1,2,4].map(x=><option key={x} value={x}>{x} 倍</option>)}</select></label><label><input type="checkbox" checked={presentation.manualReduced} onChange={e=>presentation.setReduced(e.target.checked)}/>減少動畫</label><button aria-pressed={!presentation.muted} onClick={()=>void presentation.toggleMuted()}>{presentation.muted?'開啟音效':'關閉音效'}</button><label>音量<select aria-label="音量" value={presentation.volume} onChange={e=>presentation.setVolume(Number(e.target.value))}>{[0,.1,.2,.4].map(x=><option key={x} value={x}>{Math.round(x*100)}%</option>)}</select></label><button disabled={presentation.muted} onClick={()=>void presentation.preview()}>試聽音效</button>{presentation.audioError&&<span role="status">此瀏覽器無法啟用音效。</span>}</section>
 <EventTimeline rows={currentRows} onAdd={(type,month)=>add(type,undefined,month)} scenario={scenario} month={at} editable={mode==='編輯'} seekLimit={horizon} onStart={()=>{begin();return true;}} onMove={move} onOpen={e=>edit(e)} onSeek={m=>{begin();setMonth(m);}}/>
 {mode==='編輯'&&<section aria-label="人生事件"><h2>人生事件</h2>{events.length?<ol>{events.map(e=><li key={e.id}>第 {e.month} 月 · {eventNames[e.type]}{'incomeId' in e?' · '+labels.get(e.incomeId):'expenseId' in e?' · '+labels.get(e.expenseId):''}<div className="actions"><button onClick={()=>{begin();setMonth(e.month);}}>查看第 {e.month} 月</button><button disabled={e.month<=(scenario.forkMonth??0)} onClick={()=>edit(e)}>編輯此事件</button><button disabled={e.month<=(scenario.forkMonth??0)} onClick={()=>edit(e,false,true)}>移除此事件</button></div></li>)}</ol>:<p>尚未安排事件。</p>}</section>}
 <footer><small>一次性人生遊戲：重新整理或關閉頁面即結束本局。金額為新臺幣；推演依你設定的事件與假設，不自動推測市場。</small></footer></div>
 {customManager&&<CustomCardManager game={game} scenarioId={scenario.id} onApply={(base,next)=>{if(base!==game)throw Error('預覽已過期，請重新設定');setGame(next);setMessage('自訂模板已更新，已出牌事件與財務不變。');}} onPlay={id=>{setCustomManager(false);setCustomPlay({id,fromManager:true});}} onLocate={month=>{closeModals();setMonth(month);setPlaying(false);}} onClose={()=>setCustomManager(false)} returnFocus={opener.current}/>}
 {customPlay&&<CustomCardPlay game={game} scenarioId={scenario.id} cardId={customPlay.id} month={at} onApply={(base,next)=>{if(base!==game)throw Error('預覽已過期，請重新設定');setGame(next);closeModals();setMessage('整張自訂卡牌已套用，一筆人生修改紀錄；可推進月份查看各效果。');}} onClose={()=>{const back=customPlay.fromManager;setCustomPlay(null);setCustomManager(back);}} returnFocus={opener.current}/>}
 {housing&&<HousingWorkspace scenario={scenario} snapshot={current} onChoose={add} onLocate={month=>{closeModals();setMonth(month);setPlaying(false);}} onClose={()=>setHousing(false)} returnFocus={opener.current}/>}
 {goalsOpen&&<GoalsPanel game={game} activeId={scenario.id} month={at} onApply={(base,next)=>{if(base!==game)throw Error('預覽已過期，請重新設定');setGame(next);setMessage('本局目標已更新，財務與事件保持不變。');}} onLocate={(id,month)=>{closeModals();setActive(id);setMonth(month);setMode('體驗');setPlaying(false);}} onBaseline={()=>{setGoalsOpen(false);setBaselineOpen(true);}} onClose={()=>setGoalsOpen(false)} returnFocus={opener.current}/>}
 {branchesOpen&&<BranchManager game={game} activeId={scenario.id} month={at} onApply={applyManaged} onSelect={id=>{closeModals();setActive(id);setMode('體驗');setPlaying(false);}} onClose={()=>setBranchesOpen(false)} returnFocus={opener.current}/>}
 {past&&<PastDecision event={past.event} forkMonth={past.forkMonth} onOriginal={()=>{const choice=past;if(choice.base!==game){setPast(null);setMessage('預覽已過期，請重新開啟');return;}setPast(null);edit(choice.draft,false,choice.removing,true);}} onBranch={branchPast} onClose={()=>setPast(null)} returnFocus={opener.current}/>}
 {baselineOpen&&<BaselinePanel game={game} activeId={scenario.id} onRevise={applyBaseline} onCreate={startSimulation} onClose={()=>setBaselineOpen(false)} returnFocus={opener.current}/>}
 {recurring&&<RecurringWorkspace scenario={scenario} snapshot={current} returnFocus={opener.current} onClose={()=>setRecurring(false)} onChoose={add} onLocate={month=>{closeModals();setPlaying(false);setMonth(month);}}/>}
 {investment&&<InvestmentWorkspace scenario={scenario} snapshot={current} returnFocus={opener.current} onClose={()=>setInvestment(false)} onChoose={add} onLocate={month=>{closeModals();setPlaying(false);setMonth(month);}}/>}
 {insurance&&<InsuranceWorkspace scenario={scenario} snapshot={current} returnFocus={opener.current} onClose={()=>setInsurance(false)} onChoose={add} onLocate={month=>{closeModals();setPlaying(false);setMonth(month);}}/>}
 {career&&<CareerWorkspace scenario={scenario} snapshot={current} returnFocus={opener.current} onClose={()=>setCareer(false)} onChoose={add} onLocate={month=>{closeModals();setPlaying(false);setMonth(month);}}/>}
 {garage&&<GarageWorkspace scenario={scenario} snapshot={current} returnFocus={opener.current} onClose={()=>setGarage(false)} onConfigure={()=>{setGarage(false);setMode('編輯');setLibraryQuery('');setCategory('交通與貸款');setLibrary(true);}} onChoose={add} onLocate={month=>{closeModals();setPlaying(false);setMonth(month);}}/>}
 {family&&<FamilyWorkspace key={epoch+':'+scenario.id} project={project} scenario={scenario} snapshot={current} returnFocus={opener.current} onClose={()=>setFamily(false)} onConfigureEducation={()=>{setFamily(false);setMode('編輯');setLibraryQuery('');setCategory('教育');setLibrary(true);}} onConfigure={()=>{setFamily(false);setMode('編輯');setLibraryQuery('');setCategory('家庭');setLibrary(true);}} onApply={apply} onLocate={m=>{closeModals();setPlaying(false);setMonth(m);}}/>}
 {profileEditor&&<ProfileEditor key={epoch+':'+scenario.id} scopeLabel="目前模擬（不修改本局起點）" project={project} scenario={scenario} onApply={apply} onClose={()=>setProfileEditor(false)} returnFocus={opener.current}/>}
 {appearanceEditor&&<AppearanceEditor project={project} scenario={scenario} onApply={apply} onClose={()=>setAppearanceEditor(false)} returnFocus={opener.current}/>}
 {editor&&<EditorDock key={scenario.id+':'+editor.event.id}>
 {editor&&isRecurringEvent(editor.event)&&<RecurringEventEditor key={epoch+':'+editor.event.id} project={project} scenario={scenario} {...editor} event={editor.event} onApply={apply} onClose={()=>setEditor(null)} returnFocus={opener.current}/>}
 {editor&&isInvestmentEvent(editor.event)&&<InvestmentEventEditor key={epoch+':'+editor.event.id} project={project} scenario={scenario} {...editor} event={editor.event} onApply={apply} onClose={()=>setEditor(null)} returnFocus={opener.current}/>}
 {editor&&isInsuranceEvent(editor.event)&&<InsuranceEventEditor key={epoch+':'+editor.event.id} project={project} scenario={scenario} {...editor} event={editor.event} onApply={apply} onClose={()=>setEditor(null)} returnFocus={opener.current}/>}
 {editor&&isCareerEvent(editor.event)&&<CareerEventEditor key={epoch+':'+editor.event.id} project={project} scenario={scenario} {...editor} event={editor.event} onApply={apply} onClose={()=>setEditor(null)} returnFocus={opener.current}/>}
 {editor&&isTransportEvent(editor.event)&&<TransportEventEditor key={epoch+':'+editor.event.id} project={project} scenario={scenario} {...editor} event={editor.event} onApply={apply} onClose={()=>setEditor(null)} returnFocus={opener.current}/>}
 {editor&&isPlanCard(editor.event)&&<FamilyPlanEditor key={epoch+':'+editor.event.id} project={project} scenario={scenario} {...editor} event={editor.event} onApply={apply} onClose={()=>setEditor(null)} returnFocus={opener.current}/>}
 {editor&&isFamilyCard(editor.event)&&<FamilyEventEditor key={epoch+':'+editor.event.id} project={project} scenario={scenario} {...editor} event={editor.event} onApply={apply} onClose={()=>setEditor(null)} returnFocus={opener.current}/>}
  {editor&&isFinancialEvent(editor.event)&&<EventEditor key={epoch+':'+editor.event.id} project={project} scenario={scenario} {...editor} event={editor.event} onApply={apply} onClose={()=>setEditor(null)} returnFocus={opener.current}/>}
 </EditorDock>}
 {library&&<EventLibrary query={libraryQuery} onQuery={setLibraryQuery} selected={librarySelection} onCategory={setCategory} initialCategory={category} currentMonth={at} scenario={scenario} onChoose={add} onClose={()=>setLibrary(false)} returnFocus={opener.current}/>}
 {inspecting&&<WorldInspector area={inspecting} snapshot={current} onClose={()=>setInspecting(null)} onConfigure={configure} onRetirement={()=>{setInspecting(null);setCareer(true);}} returnFocus={opener.current}/>}
 {memoir&&<LifeMemoir project={project} active={active} month={at} onJump={(id,m)=>{closeModals();setPlaying(false);setActive(id);setMode('體驗');setMonth(m);}} onClose={()=>setMemoir(false)} returnFocus={opener.current}/>}
 {gapPlan&&<GapDecision project={project} scenario={scenario} month={at} returnFocus={opener.current} onClose={()=>setGapPlan(false)} onApply={(p,target,source)=>{apply(p);setActive(target);if(target!==source){setSelected([source,target]);setMode('平行人生');}}}/>}
 {arrivalGroups.length>0&&<EventArrival key={arrivalScope+':'+at} arrivals={arrivalGroups} project={project} reduced={presentation.reduced} canContinue={at<horizon} onClose={()=>setArrival(null)} onContinue={()=>{setArrival(null);setPlaying(at<horizon);}} returnFocus={opener.current}/>}
 {gapChoices&&<CashGapChoices onPlan={()=>{setGapChoices(false);setGapPlan(true);}} project={project} scenario={scenario} rows={currentRows} month={at} onClose={()=>setGapChoices(false)} onRewind={m=>{setGapChoices(false);setMonth(m);}} onSource={()=>{setGapChoices(false);if(scenario.parentId)setActive(scenario.parentId);}} onConfirm={confirmGap} returnFocus={opener.current} error=""/>}
 </main>;
}

function ReplaceWorkspace({from,onConfirm,onClose,returnFocus}:{from:string;onConfirm:()=>void;onClose:()=>void;returnFocus:HTMLElement|null}){const ref=useModalFocus(true,onClose,returnFocus);return <section ref={ref} className="editor" role="dialog" aria-modal="true" aria-label="重新開局確認"><div className="gapChoices"><h2>確認開啟{from}</h2><p>確認會結束目前這一局，包含所有人生分支與決策；取消可繼續本局與建立草稿。</p><button onClick={onClose}>取消替換，保留工作與草稿</button><button onClick={onConfirm}>確認替換目前工作</button></div></section>;}
