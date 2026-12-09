import {npcs} from '../content/npcs/index.js';
import {formatMoney} from './money.js';
import { routeToNearest } from '../world/pathfinding.ts';

const mod = (function(){
 const W=31,H=22,spawn={x:12,y:10};
 const buildings=[
 {x:3,y:6,w:5,h:4,name:'林姨的住處',key:'home'},{x:10,y:3,w:6,h:4,name:'阿哲修車行',key:'shop'},
 {x:23,y:3,w:6,h:4,name:'宜君的麵包店',key:'bread'},{x:4,y:15,w:7,h:5,name:'溪谷早市',key:'market'},
 {x:23,y:14,w:6,h:5,name:'河畔公園',key:'park'},{x:3,y:1,w:5,h:4,name:'北坡果園・山莊',key:'lodge',zone:'orchard'},
 {x:1,y:12,w:4,h:2,name:'檐下雜貨舖',key:'grocery'}, {x:22,y:0,w:7,h:3,name:'渡口二手車行',key:'dealer'}, {x:13,y:12,w:2,h:3,name:'溪谷地政站',key:'office'}];
 const landmarks=[
 {id:'orchard',x:5,y:5,name:'北坡果園',text:'工寮外掛著風乾的果皮。掛牌寫著：遇到大雨，請沿修車行右邊的街走下坡。'},
 {id:'bridge',x:17,y:16,name:'下游木橋',text:'木橋連著早市與河畔公園。水漲過橋腳時，孟叔會改讓大家從上游搬貨。'},
 {id:'lookout',x:26,y:10,name:'河堤觀景台',text:'站在這裡能看見整條溪。對岸只亮了幾盞燈，公園旁已開始按順序搭攤位。'},
 {id:'estate',x:15,y:18,name:'河畔宅地',text:'坡地前方接著街道，這裡是地政站代管的地塊。'}];
 const trees=[[0,0],[1,2],[2,0],[8,0],[9,2],[16,1],[17,0],[20,0],[22,1],[25,0],[29,1],[30,0],[1,7],[1,12],[2,14],[0,16],[1,19],[2,21],[12,21],[14,20],[16,19],[17,21],[21,20],[22,21],[29,20],[30,21],[30,13],[21,12],[15,13],[12,15],[20,10],[21,9],[0,21],[16,10]];
 for(const x of [9,10,11,12,13])for(const y of [0,1])if(!trees.some(p=>p[0]===x&&p[1]===y))trees.push([x,y]);
 const treeIndex=new Set(trees.filter(([x,y])=>!(x>=13&&x<=16&&y>=18&&y<=20)&&!(x===2&&y===14)&&!buildings.some(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h)).map(p=>p.join(',')));
 for(let i=trees.length-1;i>=0;i--)if(!treeIndex.has(trees[i].join(',')))trees.splice(i,1);
 function terrain(x,y){
   if(x===18||x===19)return [8,9,16,17].includes(y)?'bridge':'water';
   if(x>=20&&x<=21&&y>=6&&y<=7||x>=14&&x<=16&&y===18||y===8||y===9||y===16||y===17||x>=11&&x<=13&&y>5&&y<19||x>=24&&x<=26&&y>6&&y<15||x>=4&&x<=6&&y>3&&y<15||x>=6&&x<=8&&y===14)return 'road';
   return (x*11+y*7)%13===3?'flowers':(x+y)%2?'alt':'grass';
 }
 function blocked(x,y){return x<0||y<0||x>=W||y>=H||terrain(x,y)==='water'||buildings.some(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h)||treeIndex.has(x+','+y);}
 function driveable(x,y){return !blocked(x,y)&&['road','bridge'].includes(terrain(x,y));}
 function nearestPath(from,goals,can=(x,y)=>!blocked(x,y)){
   return routeToNearest(W,H,from,goals,can);
 }
 function path(from,to,can){return nearestPath(from,[to],can);}
 const start=(weather=Math.random()<.36?'wet':'clear',incident=null)=>({step:'start',cash:28000,debt:0,expense:0,income:0,route:null,last:'',festival:null,supply:null,weather,incident,bump:0,ledger:[],journal:[]});
 const quest={start:['home','到家門口找房東林姨'],quote:['shop','到修車行聽阿哲估價'],workNight:['bread','去麵包店和宜君確認夜班'],workDay:['market','去早市跟小岑談白天的工作'],repay:['shop','薪水入帳了，回修車行處理分期'],fullClose:['home','領到夜班報酬後，回家處理下月的固定開銷'],dayClose:['market','回早市找小岑，談一個不需要機車的安排'],park:['park','去河畔公園看看孟叔貼的告示'],breadPrep:['bread','回麵包店和宜君確認點燈節的食材'],marketPrep:['market','到早市跟小岑一起清點物資'],detour:['bridge','去下游木橋確認臨時改道'],rush:['bread','宜君收到加單，去麵包店談條件'],lamps:['lookout','到河堤觀景台看看壞掉的燈具'],light:['park','穿過廣場，到河畔公園看點燈節'],homeward:['home','帶著點燈節的結果，回家找林姨'],finish:[null,'故事完成']};
 const item=(id,text,out=0,earn=0,d=0,next)=>({id,text,out,earn,d,next});
 const work=[
 item('full','我想修好，一次付 18,000。',18000,0,0,'workNight'),
 item('credit','我先付 7,000，後面分兩期。',7000,0,13000,'workNight'),
 item('walk','先不修。我去早市找不用騎車的工作。',0,0,0,'workDay')];
 function options(s){
   if(s.step==='start')return [item('accept','好，我先去問修車費。',0,0,0,'quote')];
   if(s.step==='quote')return work;
   if(s.step==='workNight')return [
      item('shift','接有交通補貼的夜班，下月領 30,000。',0,30000,0,s.route==='credit'?'repay':'fullClose'),
      item('shortshift','只做半班，下月領 17,000。',0,17000,0,s.route==='credit'?'repay':'fullClose')];
   if(s.step==='workDay')return [
      item('marketday','接早市白班，下月先領 18,000。',0,18000,0,'dayClose'),
      item('marketpart','接短班，下月領 13,000。',0,13000,0,'dayClose')];
   if(s.step==='repay')return [
      item('payone','照約定付第一期 6,500，剩下留作備用金。',6500,0,-6500,'park'),
      item('payall','兩期都繳清，這次付 13,000。',13000,0,-13000,'park')];
   if(s.step==='fullClose')return [
      item('reserve','先留現金，其他費用下次再說。',0,0,0,'park'),
      item('monthly','先買 8,000 的必要維護方案，車照常使用。',8000,0,0,'park')];
   if(s.step==='dayClose')return [
      item('rain','付 7,000 買雨具與月票，接下來能穩定開工。',7000,0,0,'park'),
      item('single','這次先不綁定班表，把現金留著。',0,0,0,'park')];
   if(s.step==='park')return [
      item('stall',s.route==='walk'?'我用推車送貨，先接早市的小攤。':'我有車，可以接原本要取消的麵包攤。',s.route==='walk'?6000:10000,0,0,s.route==='walk'?'marketPrep':'breadPrep'),
      item('join','我願意幫忙，但想用工時換報酬，不先墊錢。',0,0,0,'marketPrep')];
   if(s.step==='breadPrep')return [
      {...item('large','多備一批，先墊 9,000；賣完收 48,000，雨大可能只收 10,000。',9000,0,0,'light'),earnOn:'large'},
      {...item('preorder','收預訂再準備；先收 8,000 訂金，少做一些。',4000,8000,0,'light'),earnOn:'preorder'}];
   if(s.step==='marketPrep')return s.festival==='stall'?[
      {...item('cart','做一小車物資，先墊 4,000；視雨勢收 14,000 到 25,000。',4000,0,0,'light'),earnOn:'cart'},
      {...item('shared','把預約取貨和原攤合在一起。',2000,0,0,'light'),earnOn:'shared'}]:[
      {...item('watch','在橋邊顧攤到結束，約定工錢 14,000。',0,0,0,'light'),earnOn:'watch'},
      {...item('early','只做前半段，把晚上留給原本工作。',0,0,0,'light'),earnOn:'early'}];
   if(s.step==='detour')return [
    {...item('carryTogether',s.flags?.cart||s.flags?.route?(s.estate?.car?'改走可通行的街道，用小貨車照原計畫交貨。':'用借來的推車或巡查便道，照原計畫送。'):'跟街坊分批搬，這批少收 3,000。',0,0,0,'light'),bump:s.flags?.cart||s.flags?.route?0:-3000},
    {...item('hireVan','花 3,500 請人補一趟運送，保留原販售收入。',3500,0,0,'light'),bump:0}];
   if(s.step==='rush')return [
    {...item('stayOrder','照之前講好的安排，不再接新單。',0,0,0,'light'),bump:0},
    {...item('trueOrder',s.flags?.pledge?'名單確認有人買。多墊 3,000，結帳多收 12,000。':'加訂一小批。多墊 6,000；放晴才多收 14,000，下雨只多收 2,000。',s.flags?.pledge?3000:6000,0,0,'light'),bump:s.flags?.pledge?12000:s.weather==='wet'?2000:14000}];
   if(s.step==='lamps')return [
    {...item('smallLights',s.flags?.bulbs?'拿備用燈泡換上，照原計畫開攤。':'縮小照明範圍，不加新成本；結帳少收 4,000。',0,0,0,'light'),bump:s.flags?.bulbs?0:-4000},
    {...item('buyLights','合買新燈 4,500，按原計畫開攤。',4500,0,0,'light'),bump:0}];
   if(s.step==='light'){
      const reward={large:s.weather==='wet'?10000:48000,preorder:18000,cart:s.weather==='wet'?14000:25000,shared:16500,watch:14000,early:9000}[s.supply]||0;
      const total=Math.max(0,reward+s.bump);
      return [item('settle','把今天實收的 '+formatMoney(total)+' 記下來。',0,total,0,'homeward')];
   }
   if(s.step==='homeward')return [
      item('homebuffer',s.debt?'把最後一期付清，保留剩下的預備金。':'把剩下的錢留作預備金。',s.debt,0,-s.debt,'finish'),
      item('homegift',s.debt?'先付最後一期，再出 4,000 補公用工具。':'出 4,000 補公用工具，留些現金給自己。',s.debt+4000,0,-s.debt,'finish'),...(s.debt>s.cash?[item('homeplan','先付手上付得起的部分，剩餘款留在負債欄。',s.cash,0,-s.cash,'finish')]:[])];
   return [];
 }
 function quote(s,id){
   const x=options(s).find(c=>c.id===id);if(!x)return null;
   const month=s.step==='workNight'||s.step==='workDay';
   const living=month?19000:0;
   const income=x.earn,expense=x.out+living,cash=s.cash+income-expense,debt=s.debt+x.d;
   return {...x,cash,debt,income,expense,can:cash>=0&&debt>=0&&(x.next!=='repay'||cash>=6500),lines:[...(income?[[s.step==='light'?'點燈節結算':s.step==='breadPrep'?'預訂訂金':'打工報酬',income]]:[]),...(living?[['下月固定開銷',-living]]:[]),...(x.out?[['本次支出',-x.out]]:[])]};
 }
 function apply(s,id){
  const p=quote(s,id);if(!p?.can)return null;
  const summary=s.step==='quote'?{full:'阿哲修好機車。你用現金換回了夜班的通勤選項。',credit:'阿哲同意分期。夜班回來了，還款也排進之後的日子。',walk:'你沒修車，把空檔留給走得到的早市。'}[id]:s.step==='park'?(id==='stall'?'你決定先墊貨本，點燈節的收入要等交貨才算。':'你不墊貨本，和早市談好用實際工時換報酬。'):s.step==='light'?'說好的報酬已入帳，現在要把最後一筆固定承諾結清。':null;
  const next=p.next==='light'&&p.earnOn&&s.incident?s.incident:p.next;
  return {...s,step:next,bump:p.bump??s.bump,cash:p.cash,debt:p.debt,income:p.income,expense:p.expense,
   route:s.step==='quote'?id:s.route,festival:s.step==='park'?id:s.festival,supply:p.earnOn||s.supply,
   weather:s.step==='park'?(s.weather||'clear'):s.weather,last:id,ledger:[...s.ledger,...p.lines],
   journal:summary?[...s.journal,summary]:s.journal};
 }
 const target=21000;
 const phase=s=>['park','breadPrep','marketPrep','detour','rush','lamps'].includes(s.step)?1:['light','homeward','finish'].includes(s.step)?2:0;
 const chapters=[
  {name:'雨後的機車',when:'第一週・晨雨',caption:'找到一個能去上班的辦法'},
  {name:'河水又漲了',when:'隔月・雨勢加劇',caption:'讓點燈節的攤位開得起來'},
  {name:'有人把燈留在門口',when:'點燈節・入夜',caption:'領到報酬，記得把承諾帶回家'}
 ];
 function epilogue(s){
  const job=s.route==='walk'?'你沒有為了夜班硬接一筆修車費，而是靠步行能到的早市站穩。':'你讓機車重新上路，也把夜班帶回這本帳。';
  const light=s.festival==='stall'?'你用準備好的物資幫河畔攤位開張。':'你把時間換成收入，也成了街坊靠得住的那個人。';
  const end=s.last==='homegift'?'林姨把你補上的工具收好，下回誰需要，就到門口來借。':'林姨把燈掛在門邊。「留點錢給自己，明天也有路可以走。」';
  return [job,light,end];
 }
 const api={W,H,spawn,buildings,npcs,landmarks,trees,terrain,blocked,driveable,path,nearestPath,start,quest,options,quote,apply,target,phase,chapters,epilogue};
 return api;
})();

export default mod;
