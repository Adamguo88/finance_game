const assert = require('node:assert/strict');
const {routeToNearest}=require('../src/world/pathfinding.ts');
const from = {x:2,y:2}, east={x:4,y:2}, south={x:2,y:4};
assert.deepEqual(routeToNearest(5,5,from,[south,east],()=>true),[{x:2,y:3},south]);
assert.deepEqual(routeToNearest(5,5,from,[east,south],()=>true),[{x:3,y:2},east]);
assert.deepEqual(routeToNearest(5,5,from,[east,south],(x,y)=>x<=2),[{x:2,y:3},south]);
assert.equal(routeToNearest(5,5,from,[east],(x,y)=>x!==3),null);
assert.deepEqual(routeToNearest(5,5,from,[east,from],()=>true),[]);
const {default:g}=require('../src/domain/model.js');
for(const place of Object.values(g.npcs)){
 const targets=[[0,1],[-1,0],[1,0],[0,-1]].map(([dx,dy])=>({x:place.x+dx,y:place.y+dy}));
 const reference=targets.map(x=>g.path(g.spawn,x)).filter(Boolean).sort((a,b)=>a.length-b.length)[0];
 assert.deepEqual(g.nearestPath(g.spawn,targets),reference,place.name);
}
console.log('Shortest eligible route, tie preference, vehicle blockers and NPC approach checked.');
