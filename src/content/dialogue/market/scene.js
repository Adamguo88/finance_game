import {npcs} from '../../npcs/index.js';

export const scene=(npc,title,lead,aside)=>({npc,name:npcs[npc].name,title,lead,aside});
