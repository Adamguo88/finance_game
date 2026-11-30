import type {Profile} from './model';
import type {AvatarPresentation} from './avatar-metadata';
import {parseProject} from './project';
export function createLifeProject(name:string,profile:Profile,id:string,presentation?:AvatarPresentation){
 return parseProject({format:'life-studio',scenarios:[{id,name,parentId:null,forkMonth:null,revision:1,profile:structuredClone(profile),events:[],history:[],...(presentation?{presentation:structuredClone(presentation)}:{})}]});
}
