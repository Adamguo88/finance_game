import {riskSeason} from '../../../domain/risk-seasons.js';
import {exchanges as beginning} from './opening.js';
import {exchanges as bulk, bulkScene} from './bulk.js';
import {exchanges as split, splitScene} from './split.js';
import {exchanges as day, dayScene} from './day.js';

const exchanges = {...beginning, ...bulk, ...split, ...day};
const routeScenes = {big:bulkScene,small:splitScene,day:dayScene};

export {openingSpeech} from './opening.js';
export const playerReply = x => exchanges[x.id]?.[0] ?? ('我想先試試「'+x.name+'」。');

export function seasonScene(s){
 const chapter=riskSeason(s);
 return (routeScenes[chapter.route] ?? bulkScene)(s,chapter);
}

// Use only confirmed or quoted terms; do not expose a hidden buyer result in a reply.
export function npcResponse(x,money){
 if(x.order)return '好，這個規模本週要先墊 '+money(x.order.cost)+'。照量交的款，要等第 '+(x.order.payWeek+1)+' 週傍晚才收。';
 return exchanges[x.id]?.[1] ?? '好，我們先把這個做法算一遍。你確認後，我再照這個方案記帳。';
}
