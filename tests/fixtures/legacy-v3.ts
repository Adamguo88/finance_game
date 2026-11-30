import {initialProject} from '../../src/domain/model';
import type {ScenarioV3} from '../../src/domain/model-v3';
import type {V3MappingPlan} from '../../src/domain/migration-v3-mappings';
import {createV3MigrationSession} from '../../src/domain/migration-v3-session';
/** Small synthetic legacy tree with an explicit, already supported V3 mapping. */
export function legacyV3Fixture(id='legacy'){
 const source=structuredClone(initialProject);source.scenarios[0].id=id;source.scenarios[0].profile.age=89;const old=source.scenarios[0],p=old.profile,period={startMonth:0,endMonth:null};
 const next:ScenarioV3={id,name:old.name,parentId:null,forkMonth:null,revision:1,engineVersion:'3.0.0',events:[],history:[],profile:{id:p.id,version:p.version,age:p.age,cash:p.cash,incomes:[{...period,id:'income',name:'原收入',kind:'other',amount:p.income}],expenses:[{...period,id:'cost',name:'原支出',kind:'living',amount:p.expenses}],assets:[{...period,id:'asset',name:'原資產',kind:'other',openingValue:p.assets}],liabilities:[]}};
 const mapping:V3MappingPlan={scenarioId:id,revision:1,context:'current',confirmLegacyZeroCosts:false,schedules:[],events:[],rows:[{category:'income',sourceId:null,targetIds:['income']},{category:'expenses',sourceId:null,targetIds:['cost']},{category:'assets',sourceId:null,targetIds:['asset']},{category:'debt',sourceId:null,targetIds:[]}]};
 return {source,next,mapping,asV5:()=>createV3MigrationSession(source,[next],[mapping]).getPreview().candidate};
}
