'use strict';
const a=require('node:assert/strict'),m=require('../src/map'),e=require('../src/engine');
const s=e.newState();
for(const r of m.mapLifePlans){a(r.path.length>1);a.deepEqual(r.path[0],r.a);a.deepEqual(r.path.at(-1),r.b);
 for(let i=0;i<r.path.length;i++){const v=r.path[i];a(m.passable(...v));if(v[0]===18||v[0]===19)a([8,9,16,17].includes(v[1]));if(i){const p=r.path[i-1];a.equal(Math.abs(v[0]-p[0])+Math.abs(v[1]-p[1]),1);}}
}
a(m.mapLifePlans.some(r=>r.path.some(p=>p[0]===18)));
s.lots.low.stage='ready';s.lots.low.level=2;s.lots.low.listing={};
const types=['house','office','tower','development'].map(kind=>{s.lots.low.kind=kind;return m.mapArt(s);});
a.equal(new Set(types).size,4);a(types.every(v=>v.includes('整棟待售')&&v.includes('data-town-life')));
function node(){return {attrs:{},setAttribute(k,v){this.attrs[k]=v},textContent:''}}
const people=Array.from({length:6},()=>{
 const n=node(),speech=node(),umbrella=node(),txt=node();
 speech.querySelector=()=>txt;n.querySelector=k=>k==='[data-town-say]'?speech:umbrella;
 return {n,speech,umbrella,txt};
});
const svg={matches:k=>k==='svg',querySelectorAll:()=>people.map(p=>p.n)};
const before=JSON.stringify(s);
m.townLifeFrame(svg,s,0);const first=people[0].n.attrs.transform;
m.townLifeFrame(svg,s,1800);a.notEqual(people[0].n.attrs.transform,first);
m.townLifeFrame(svg,s,7200);a(people.slice(0,2).every(p=>p.speech.attrs.visibility==='visible'&&p.txt.textContent.length));
a.equal(JSON.stringify(s),before);
s.weather=s.t+60;m.townLifeFrame(svg,s,7300);a.equal(people[0].umbrella.attrs.visibility,'visible');a.equal(people[5].n.attrs.visibility,'hidden');a.equal(people[0].txt.textContent,'過橋小心。');
console.log('PASS scenery identities, sale signs, 6 walkable ambient loops including a bridge, simultaneous speech, rain, inert economy');
