import {describe,it,expect} from 'vitest';
import {initialProject} from '../src/domain/model';
import {forkScenario} from '../src/domain/scenarios';
import {renameScenario,descendantIds,deleteScenarioTree} from '../src/domain/branch-management';
import {exportProject,importProject} from '../src/domain/project';

describe('分支管理',()=>{
 it('預覽子樹後一次刪除並保留其餘人生',()=>{
  const one=forkScenario(initialProject,{scenarioId:'original',revision:1},'child','分支',1);
  const two=forkScenario(one,{scenarioId:'child',revision:1},'grandchild','孫分支',2);
  expect(descendantIds(two,'child')).toEqual(['child','grandchild']);
  const result=deleteScenarioTree(two,{scenarioId:'child',revision:1});
  expect(result.scenarios.map(item=>item.id)).toEqual(['original']);
  expect(importProject(exportProject(result))).toEqual(result);
  expect(two.scenarios).toHaveLength(3);
 });
 it('拒絕唯一人生及過期操作，改名不改財務修訂',()=>{
  expect(()=>deleteScenarioTree(initialProject,{scenarioId:'original',revision:1})).toThrow('至少保留');
  const renamed=renameScenario(initialProject,{scenarioId:'original',revision:1},' 新名稱 ');
  expect(renamed.scenarios[0]).toMatchObject({name:'新名稱',revision:1,history:[]});
  expect(()=>renameScenario(renamed,{scenarioId:'original',revision:2},'錯誤')).toThrow('過期');
 });
});
