import mainStreet from './main-street.js';
import market from './market.js';
import townServices from './town-services.js';

// Registry keys are stable actor/location IDs used by maps, quest stops and dialogue scripts.
const profiles = {...mainStreet, ...market, ...townServices};
export const npcs = Object.freeze(Object.fromEntries(Object.entries(profiles).map(([id, profile])=>[
 id, Object.freeze({id,...profile,title:profile.job+'・'+profile.name,role:(profile.roleTitle??profile.job)+'・'+profile.about}),
])));

export const playerName = '阿岑';
export const spotTitle = spot => spot?.title ?? spot?.name ?? '';
