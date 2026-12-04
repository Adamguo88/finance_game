import type {Project} from '@/domain/project';
/** Read-only provenance. Management commands and undo remain outside this UI batch. */
export function ScenarioLineage({project,active}:{project:Project;active:string}){
 const byId=new Map(project.scenarios.map(s=>[s.id,s]));
 return <section className="scenarioLineage" aria-label="人生來源關係"><h3>人生來源</h3><ol>{project.scenarios.map(s=>{let depth=0,parent=s.parentId;while(parent&&depth<20){depth++;parent=byId.get(parent)?.parentId??null;}return <li key={s.id} aria-current={s.id===active?'true':undefined} style={{marginLeft:Math.min(depth,4)*12}}><strong>{s.name}</strong><span>{s.parentId?`${byId.get(s.parentId)?.name??'來源人生'} · 第 ${s.forkMonth} 月分支`:'獨立起始人生'}</span></li>;})}</ol><p>修改不會沿來源關係自動傳播。</p></section>;
}
