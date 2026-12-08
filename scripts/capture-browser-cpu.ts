import type {Page} from '@playwright/test';
import {writeFileSync} from 'node:fs';
interface Frame {functionName:string;url:string;scriptId:string;lineNumber:number;columnNumber:number}
interface Profile {nodes:{id:number;callFrame:Frame;children?:number[]}[];samples?:number[];timeDeltas?:number[];startTime:number;endTime:number}
/** Optional diagnostics only: attach to Chromium without changing game state or its commands. */
export async function captureBrowserCpu(page:Page,prefix:string,action:()=>Promise<void>){
 const cdp=await page.context().newCDPSession(page);
 await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:1000});await cdp.send('Profiler.start');
 try{await action();}finally{
  const {profile}=await cdp.send('Profiler.stop') as {profile:Profile};
  writeFileSync(prefix+'.cpuprofile',JSON.stringify(profile));
  const nodes=new Map(profile.nodes.map(n=>[n.id,n])),parents=new Map<number,number>(),self=new Map<number,number>(),inclusive=new Map<number,number>();
  for(const node of profile.nodes)for(const child of node.children??[])parents.set(child,node.id);
  for(const [i,id] of (profile.samples??[]).entries()){
   const elapsed=(profile.timeDeltas?.[i]??0)/1000;self.set(id,(self.get(id)??0)+elapsed);
   let current:number|undefined=id;while(current!==undefined){inclusive.set(current,(inclusive.get(current)??0)+elapsed);current=parents.get(current);}
  }
  await cdp.send('Debugger.enable');const sources=new Map<string,string>();
  async function describe(id:number){
   const frame=nodes.get(id)!.callFrame;let excerpt='';
   if(frame.url.startsWith('http://127.0.0.1:')){
    if(!sources.has(frame.scriptId)){try{const {scriptSource}=await cdp.send('Debugger.getScriptSource',{scriptId:frame.scriptId});sources.set(frame.scriptId,scriptSource);}catch{sources.set(frame.scriptId,'');}}
    excerpt=(sources.get(frame.scriptId)?.split('\n')[frame.lineNumber]??'').slice(frame.columnNumber,frame.columnNumber+260);
   }
   return {id,...frame,selfSampledMs:Math.round((self.get(id)??0)*100)/100,inclusiveSampledMs:Math.round((inclusive.get(id)??0)*100)/100,excerpt};
  }
  const ranked=(weights:Map<number,number>)=>[...weights].sort((a,b)=>b[1]-a[1]).slice(0,30).map(([id])=>id);
  const summary={method:'Chromium main-thread sampling at requested 1000us intervals around Playwright click and comparison-visible assertion. Includes automation waits and idle; sampled wall-time estimates, not exact function duration/count. Profiling overhead makes this run unsuitable for latency before/after comparisons. Production minified locations are retained with source excerpts; inclusive entries overlap and must not be summed.',windowMs:(profile.endTime-profile.startTime)/1000,sampleCount:profile.samples?.length??0,topSelf:await Promise.all(ranked(self).map(describe)),topInclusive:await Promise.all(ranked(inclusive).map(describe))};
  writeFileSync(prefix+'.json',JSON.stringify(summary,null,2)+'\n');await cdp.detach();
 }
}
