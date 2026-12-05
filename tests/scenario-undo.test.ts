import {describe,it,expect} from 'vitest';
import {initialProject,type LifeEvent} from '../src/domain/model';
import {changeEvents,forkScenario} from '../src/domain/scenarios';
import {restoreScenarioRevision} from '../src/domain/scenario-undo';
import {exportProject,importProject} from '../src/domain/project';

const event:LifeEvent={id:'bonus',type:'oneOffCashflow',month:2,sequence:1,dependsOn:[],flowId:'bonus-flow',name:'獎金',direction:'income',purpose:'bonus',amount:500000,memberId:null};
const basis=(revision:number,scenarioId='original')=>({scenarioId,revision});
describe('歷史修訂還原',()=>{
 it('保留歷史並以新修訂還原，取消等價操作不新增歷史',()=>{
  const source=structuredClone(initialProject);
  const changed=changeEvents(source,basis(1),[event]);
  const restored=restoreScenarioRevision(changed,basis(2),1);
  expect(restored.scenarios[0].events).toEqual([]);
  expect(restored.scenarios[0].revision).toBe(3);
  expect(restored.scenarios[0].history.map(item=>item.revision)).toEqual([1,2]);
  expect(restoreScenarioRevision(restored,basis(3),1)).toEqual(restored);
  expect(importProject(exportProject(restored))).toEqual(restored);
  expect(changed.scenarios[0].events).toEqual([event]);
 });
 it('拒絕過期及分支鎖定月份的還原',()=>{
  const changed=changeEvents(initialProject,basis(1),[event]);
  const fork=forkScenario(changed,basis(2),'child','分支',2);
  const child=changeEvents(fork,basis(1,'child'),[event,{...event,id:'later',flowId:'later-flow',month:3}]);
  expect(()=>restoreScenarioRevision(changed,basis(1),1)).toThrow('過期');
  expect(()=>restoreScenarioRevision(child,basis(2,'child'),1)).not.toThrow();
  expect(child.scenarios[0]).toEqual(changed.scenarios[0]);
 });
});
