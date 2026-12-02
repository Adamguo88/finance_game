import {describe,it,expect} from 'vitest';
import {familyScenario,familyPlan} from './fixtures/family';
import {createPlanDraft,planRows,readPlanForm} from '../src/app/family-plan-form';
import {parseProject} from '../src/domain/project';
import {createEventEditSession} from '../src/domain/event-preview';
function form(extra:Record<string,string>={}){const d=new FormData();for(const [k,v] of Object.entries({month:'2',sequence:'0',name:'明確計畫',memberId:'child',purpose:'education',...extra}))d.set(k,v);return d;}
describe('explicit staged plan form',()=>{
 it('starts with no preset school, subsidy, stages or costs and stable plan identity',()=>{let id=0;const d=createPlanDraft('familyCostPlan',familyScenario(),1,()=>`id-${++id}`);expect(d).toMatchObject({type:'familyCostPlan',planId:'id-2',name:'',purpose:'',stages:[],oneOffs:[]});});
 it('round trips original nested identities and cents exactly',()=>{const e=familyPlan(),rows=planRows(e);expect(readPlanForm(e,form({name:e.name}),rows)).toEqual(e);expect(rows.stages[0].amount).toBe('6000.00');});
 it('allows adjoining phases and once costs but rejects overlaps before any commit',()=>{const s=familyScenario(),e=familyPlan(),rows=planRows(e);rows.stages.push({id:'next',name:'第二階段',startMonth:'6',endMonth:'8',amount:'120.25'});const next=readPlanForm(e,form(),rows),p=parseProject({format:'life-studio',scenarios:[s]});expect(()=>createEventEditSession(p,{scenarioId:s.id,revision:1},[next])).not.toThrow();rows.stages[1].startMonth='5';expect(()=>createEventEditSession(p,{scenarioId:s.id,revision:1},[readPlanForm(e,form(),rows)])).toThrow();expect(s.events).toEqual([]);});
 it.each(['1e2','1.001','-1',' '])('rejects malformed costs %s',amount=>{const e=familyPlan(),rows=planRows(e);rows.oneOffs[0].amount=amount;expect(()=>readPlanForm(e,form(),rows)).toThrow();});
 it('rejects missing explicit purpose, member and invalid end months',()=>{const e=familyPlan();expect(()=>readPlanForm(e,form({purpose:''}),planRows(e))).toThrow();expect(()=>readPlanForm(e,form({memberId:''}),planRows(e))).toThrow();const rows=planRows(e);rows.stages[0].endMonth='1e1';expect(()=>readPlanForm(e,form(),rows)).toThrow();});
 it('rejects nested capacities instead of clipping rows',()=>{const e=familyPlan(),rows=planRows(e);rows.stages=Array(21).fill(rows.stages[0]);expect(()=>readPlanForm(e,form(),rows)).toThrow();});
 it('reads explicit plan termination with stable event ID and selected plan',()=>{let id=0;const e=createPlanDraft('familyPlanEnd',familyScenario(),2,()=>`end-${++id}`);expect(readPlanForm(e,form({month:'4',planId:'plan'}),{stages:[],oneOffs:[]})).toEqual({id:e.id,type:'familyPlanEnd',month:4,sequence:0,dependsOn:[],planId:'plan'});});
});
