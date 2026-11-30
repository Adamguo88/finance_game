import Dexie,{type EntityTable} from 'dexie';
import {parseProject,type Project} from '@/domain/project';
export {exportProject,importProject} from '@/domain/project';
export const DATABASE_NAME='life-studio-current';
// The previous life-studio database is deliberately left untouched.
const db=new Dexie(DATABASE_NAME) as Dexie & {projects:EntityTable<{id:string;data:Project},'id'>};
db.version(1).stores({projects:'id'});
export async function saveProject(input:Project){const data=structuredClone(parseProject(input));await db.projects.put({id:'current',data});}
export async function loadProject():Promise<Project|null>{const row=await db.projects.get('current');return row?parseProject(row.data):null;}
