/** Manual synthetic measurement; no browser injection and no timing pass/fail budget. */
import {it,expect} from 'vitest';
import {performance} from 'node:perf_hooks';
import {cpus,totalmem,platform,arch} from 'node:os';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {initialProject,type Scenario,type LifeEvent} from '../src/domain/model';
import {parseProject,MAX_PROJECT_BYTES,type Project} from '../src/domain/project';
import {simulate} from '../src/domain/engine';
import {createSessionGame} from '../src/domain/session-game';
import {compareLives} from '../src/domain/life-comparison';
function optional(path:string){try{return readFileSync(path,'utf8').trim();}catch{return null;}}
function timed<T>(run:()=>T){const start=performance.now(),value=run();return {ms:performance.now()-start,value};}
it('measure a legal 20-life / 100-event / 864-month synthetic project',()=>{
 const seed=structuredClone(initialProject),base=seed.scenarios[0];
 base.profile={...base.profile,age:18,cash:0,incomes:[],expenses:[],assets:[],liabilities:[],members:[]};
 base.events=[];base.history=[];base.revision=1;
 const scenarios:Scenario[]=Array.from({length:20},(_,life)=>{
  const events:LifeEvent[]=Array.from({length:100},(_,i)=>({id:`event-${life}-${i}`,type:'recurringExpense',month:1,sequence:i,dependsOn:[],planId:`plan-${life}-${i}`,flowId:`flow-${life}-${i}`,name:`合成每月支出 ${i}`,memberId:null,amount:1,fee:0,schedule:{firstMonth:1,intervalMonths:1,endMonth:null}}));
  return {...structuredClone(base),id:`life-${life}`,name:`合成人生 ${life}`,profile:{...structuredClone(base.profile),id:`profile-${life}`},events};
 });
 const candidate:Project={format:'life-studio',scenarios},bytes=new TextEncoder().encode(JSON.stringify(candidate)).length;
 expect(bytes).toBeLessThanOrEqual(MAX_PROJECT_BYTES);
 const validation=timed(()=>parseProject(candidate)),project=validation.value;
 expect(project.scenarios).toHaveLength(20);
 const game=createSessionGame(seed,'measurement');game.project=project;
 game.origins=Object.fromEntries(project.scenarios.map(s=>[s.id,{baselineId:base.id,revision:1}]));
 simulate(project.scenarios[0]); // One explicit warm-up, not included in sample durations.
 const simulationMs:number[]=[],comparisonMs:number[]=[];
 for(let i=0;i<5;i++){
  const result=timed(()=>simulate(project.scenarios[0]));simulationMs.push(result.ms);
  expect(result.value).toHaveLength(865);expect(result.value.at(-1)!.cash).toBe(-86400);expect(result.value.at(-1)!.flows).toHaveLength(100);
 }
 for(let i=0;i<5;i++){
  const result=timed(()=>compareLives(game,'life-0','life-1'));comparisonMs.push(result.ms);
  expect(result.value.horizon).toBe(864);expect(result.value.firstFinancialDifferenceMonth).toBeNull();
 }
 const report={timestamp:new Date().toISOString(),source:{sha:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),dirty:execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim()!==''},machine:{platform:platform(),arch:arch(),node:process.version,cpu:cpus()[0]?.model,logicalCpus:cpus().length,hostMemoryBytes:totalmem(),cpuQuota:optional('/sys/fs/cgroup/cpu.max'),memoryLimit:optional('/sys/fs/cgroup/memory.max')},fixture:{lives:20,eventsPerLife:100,months:864,rawBytes:bytes,limitBytes:MAX_PROJECT_BYTES,kind:'100 explicit monthly recurring expenses; no history; no rendering'},validationMs:validation.ms,simulationMs,comparisonMs,memory:process.memoryUsage(),limits:'Informational domain timings in Node. Not browser interaction latency, rendering FPS, physical hardware acceptance, or a full 2 MB worst-case composition.'};
 const output=process.env.MEASURE_OUTPUT??'/tmp/life-studio-domain-metrics.json';writeFileSync(output,JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({output,rawBytes:bytes,validationMs:report.validationMs,simulationMs,comparisonMs}));
});
