'use strict';
let goalsDesk=false;
const goalH=()=>({DAY});
function goalsPane(a){
 const g=s.goal,active=goalLive(s),opts=[];
 const box=workShopCard(a,'兩週目標｜不用把每種生意都做大',[
  '吳秀芬：「不是帳上一百萬就會過關。這一輪想先保現金、分散收入，還是把房屋真正翻好再租？」',
  '可完全略過。選了才開始紀錄，第 15 天 05:00 對帳。不發獎金、不改小鎮地圖、不停止遊玩。'
 ]);box.id='goals-pane';box.dataset.state=g?.state??'offer';
 if(g){
  const rows=goalRows(s),now=active?s.cash:g.endCash;
  const x=workShopCard(a,GOAL_LABEL[g.kind]+(active?'｜進行中':g.state==='won'?'｜達成':g.state==='missed'?'｜未達成':'｜已撤下'),[
   '目標到 '+moment(g.end)+'；起始 '+money(g.base)+'，'+(active?'現在':'結束')+'現金 '+money(now)+'。',
   g.breach&&g.kind==='reserve'?'首次低於備金：'+moment(g.breach.at)+'，只有 '+money(g.breach.cash)+'。之後補回也不抹掉該天紀錄。':'工作、進貨、房屋工期照原有營運規則。'
  ]);x.id='goal-progress';x.dataset.plan=g.kind;
  for(const row of rows){
   const data=d=>typeof d==='number'?money(d):d;
   const p=E('p',{className:row.ok?'state':'marketNote',textContent:(row.ok?'✓ ':'○ ')+row.label+'：'+data(row.now)+'／'+data(row.want)});
   p.dataset.goalRow=row.id;p.dataset.met=String(row.ok);x.append(p);
  }
  if(g.state==='missed')x.append(E('p',{textContent:'不是遊戲失敗。這輪已停記，可回原場景，照實際缺少的項目再選。'}));
  if(g.site)x.append(E('p',{textContent:'本輪指定物件：'+nameOf(g.site)+'。改租其他屋不會補這一欄。'}));
  if(active){
   opts.push(option('等到本輪結算',moment(g.end)+'；只是推進時鐘，不會替你工作、出租或進貨。','wait',g.end));
   if(g.kind==='service'||g.kind==='upgrade'){
    for(const [k,label] of Object.entries(GOAL_MEAL)){
     if(g.kind==='service'&&g.meals[k]>=GOAL_MIN_MEALS)continue;
     opts.push(shortcutTask('去市場備 '+label,'market',{market:PLAN_FOOD[k].market,ingredient:PLAN_FOOD[k].raw}));
    }
    opts.push(shortcutTask('去目前可用攤位',relaySite(s)));
   }
   if(g.kind==='reserve')opts.push(shortcutTask('去麵包坊看看早班','job'),option('看七天現金表','列出已排的現金，不先算應收。','cwOpen'));
   if(g.kind==='service'&&g.workN<1)opts.push(shortcutTask('到第二工位看委託','garage',{arrival:'growth'}));
   if(g.site)opts.push(shortcutTask('看這間屋與租約',g.site));
   else if(g.rentN<1)for(const [k,v] of Object.entries(s.lots))if(v.tenant)opts.push(shortcutTask('看租約｜'+nameOf(k),k));
   opts.push(option('撤下本輪目標','不會回溯、補錢或刪掉原來的合約；隔一天可再挑。','goalsDrop',{site:'hall',id:g.id},true,'destructive'));
  }
 }
 if(!active){
  if(s.marketPair)opts.push(shortcutTask('去批發市場看共車','market',{arrival:'pair'}));
  const choices=[
   ['reserve',null,'每天清晨保留至少 '+money(goalFloor(s))+'，結算現金扣資產出售款後多留 8,000，有兩種實收，不新借、不發生未付。'],
   ['service',null,'四餐各至少 4 份實售，並收到一筆工坊款與一筆租金，結算無未付。只經營同一餐或等待兩週不算完成。'],
   ...goalSites(s).map(k=>['upgrade',k,'選 '+nameOf(k)+'。在期限內真的翻修、收到該屋一筆租金，另有兩班攤位售出差額為正。'])
  ];
  for(const [kind,site,detail] of choices){
   const why=goalQualify(s,kind,site,goalH());
   opts.push(option(GOAL_LABEL[kind]+(site?'｜'+nameOf(site):''),detail+(why?' '+why:''),'goalsStart',{site:'hall',kind,property:site},!why,kind==='reserve'?'primary':''));
  }
  if(!goalSites(s).length)box.append(E('p',{textContent:'要嘗試翻修目標，先準備一棟尚未翻修、未出租的住宅或商辦。'}));
 }
 opts.push(option('回公所一般服務','','goalsBack'));
 return opts;
}
