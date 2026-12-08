const assert=require('node:assert/strict');
const art=require('../src/view/art.js').default;
const world=require('../src/domain/model.js').default;
for(const b of world.buildings)assert.match(art.building(b.key),/<path/,'missing facade: '+b.key);
assert.equal(new Set(world.buildings.map(b=>art.building(b.key))).size,world.buildings.length,'every location uses its own facade');
assert.match(art.building('bread'),/facade-smoke/);
assert.match(art.building('market'),/facade-market-flags/);
for(const id of Object.keys(world.npcs)){
 assert.match(art.sprite(id),/<svg/);assert.match(art.portrait(id),/portraitArt/);
}
