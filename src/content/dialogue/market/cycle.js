import {marketThread} from '../../../domain/cycle-threads.js';
import {cycleBeat} from '../../../domain/cycle-beats.js';
import {bakeryEpisode} from './bakery.js';
import {scene} from './scene.js';

// Story beats explain how prior financial choices change people's next offers.
const dates=(s,n)=>'第 '+(s.offset+n)+' 週';
export function cycleEpisode(s){
 const beat=cycleBeat(s);
 if(beat.arc)return bakeryEpisode(s,beat.arc);
 const e=marketEpisode(s,beat),thread=marketThread(s,{previous:s.nextCheckpoint});
 return {...e,thread};
}

function marketEpisode(s,beat){
 const speak=(...copy)=>scene(beat.npc,...copy);
 if(beat.id==='checkpoint')return speak('月底，把帳攤開','美伶把「'+marketThread(s,{previous:true}).topic+'」這一段的舊契約和新收據排成兩列。','「留在這行、轉行或收隊，都得從最後這張帳開始。下個月不會把欠款抹掉。」');
 const due=s.debts.some(d=>d.due<=s.round);
 const tookOffer=s.recordHelp;
 switch(beat.id){
 case 'week-1': return speak('阿秀桌上的舊貨單',
  s.opening==='gap'
   ?'阿秀從貨架底下抽出一張簽收單：貨已送到，但買家按約要下週傍晚才匯款。供貨商的舊帳，今天早上就到期。'
   :'阿秀把沒賣完的貨往裡推了推：這次沒有大筆尾款能等，原本的攤位收入也補不完例行成本。',
  '「小岑知道這張帳能怎麼談。我先把今天得付的款寫清楚，別等不到晚上。」');
 case 'week-2': return speak('宜君的空白班表',
  s.opening==='gap'
   ?s.invoices.some(i=>i.kind==='initial')?'宜君認出阿秀寫的收貨日期：那筆已驗收的貨款今天傍晚照約入帳。':'宜君翻到那張已換成現金的收據。你提前拿到了錢，今天傍晚就不會再領一次。'
   :s.renewals?'昨早的帳總算拿到收據，可是宜君看見你下一期又得找錢。她今天剛好缺人。':'宜君還記得你沒靠新借款撐過昨天。她今天缺人，也知道後面的固定成本還沒處理。',
  '「我能給你一份現領短班。也可以幫我核對給孟叔的出貨簿，今天不領班薪，但他會知道你做過這件事。」');
 case 'week-3': return speak('阿哲掀開防雨布',
  s.sold?'棚下只剩一塊乾燥的地板：你已賣掉一件設備，今天少一條可變現的路。':due?'阿哲看著車上的送貨箱。今天又有款到期，他知道你手上有一件設備能換現金。':'阿哲把備用設備搬出來。留著，可以讓接下來每週多做一點；賣了，今天就能拿到錢。',
  '「我要買的不是你的困難，是這件設備。賣掉之後，少掉的那點收入也要算進去。」');
 case 'week-4': return speak('孟叔拿出兩份合夥條款',
  tookOffer?'孟叔翻到宜君請你核過的那頁，發現出貨與退貨都對得上。他願意少拿一點分潤。':'孟叔聽說你要現金，願意先出一筆，但把自己要分到的錢寫得清楚。',
  s.renewals>=2?'「你近來不只一次靠新錢還舊款。我可以先出錢，但這次的條件不會跟上次一樣。」':'「今天先拿錢不是白拿。我們先把接下來三週怎麼分算好，再握手。」');
 case 'week-5': return speak('美伶收起續攤申請',
  s.renewals?'美伶把每張繳清收據排開。表面上全都蓋了章，但她注意到有幾張寫的是同一筆新款。':'美伶把原本的條件和實際收付一項項勾掉，請你看手上留下的是下季本錢，還是尚未繳清的承諾。',
  '「繳完今天是一件事，下個月不必靠新債，又是另一件事。」');
 default: break;
 }
 const date=dates(s,s.round);
 if(beat.id==='slotOffer')return speak('搶時段的人來談條件',date+'，孟叔把你和阿秀核過的班表放在桌上。對方見你有紀錄，不再爭「誰先來」，改提兩份方案。','「他要熱門時段，你要的是撐得過下雨的收入。要一起擺、拿現金讓位，還是談不攏就走，這輪你可以選。」');
 if(beat.id==='slotLoss')return speak('讓出去的那兩小時',date+'，阿秀把自家桌子往旁邊推了一點。人潮轉進另一攤，你拿了讓位款，因此本週少了一段尖峰營業。','「當天收的錢沒有消失。只是現在少賣的，也得寫進當初那筆交易下面。」');
 if(beat.id==='slotDelivery')return speak('有人來領你答應的貨',date+'，宜君看見對面攤主真的來幫你留位置，也記得你答應今天先把貨交給他。','「我這裡有現領短班，但你已答應先交貨，今天不能兩邊都接。」');
 if(beat.id==='slotSurvey')return speak('哪一攤先佔了好時段？',date+'，阿秀說原先的位置被另一攤占了。對方拿得出一張班表，只是欄位上的時間被寫了兩次。','「你可以先去領今天的工錢；也可以花一個時段跟我核班表，下週把原本談不到的條件拉回桌上。」');
 if(beat.id==='delay')return speak('客戶要把尾款挪到新日期',date+'，孟叔把客戶改約的請求交給你。','「拒絕就照舊日收；同意會多拿一點，但這週拿不到那筆。先去看同一早上還有誰等你付錢。」');
 if(beat.id==='truck')return speak('改道的車趕不到原班',date+'，阿哲收到改道通知。你先前接下的單還是得交，今天卻有一筆額外運費。','「我可以告訴你哪條路變了，不會替你把舊訂單取消。先把要付的帳排一排。」');
 if(beat.id==='overlap')return speak('班表和交貨撞在同一天',date+'，宜君那邊臨時換班。你答應過的獨家交件，也可能還佔著工時。','「靠臨時工可以補這週，但答應過誰，就先把哪個時段畫出來。」');
 if(beat.id==='rent')return speak('公共設備換了收費',date+'，美伶公布這週的設備費。這一筆在開攤前到期，不會等到傍晚分款。','「現在就能看數字，你可以不接新單，但舊約和今天的固定款還是要算進去。」');
 if(beat.id==='partner')return speak('阿秀要重算分攤',date+'，合夥人想多保留一些收入，才肯先墊這週的款。','「多一筆現金能談，未來少分的三筆也得寫下來。」');
 return beat.id==='even'
  ?speak('晚到的客人和留下的貨',date+'，阿秀點完留下的貨。客人的需求有變，你原本留的現金決定有多少調整空間。','「要省下一週的固定成本，和要今天多一筆錢，不一定是同一個決定。」')
  :speak('小岑收到下一批貨的詢價',date+'，市場有新的詢價，也有人在等你把舊約結清。','「要接就先算最慢哪天入帳。少接一單，不代表你就輸了。」');
}

const narrate={
 office:'美伶先看你原本簽了哪些條件，再看新的一週有沒有空間。',
 shop:'阿哲捲起防水布，清點這週還能留下哪些設備。',
 home:'林姨把帳簿攤在門口：「天亮先付。傍晚才到的錢，等收到了再算。」',
 bread:'宜君還有一班能現領的盤點。不過你接了這個班，就不能同週去接大單或跟人改合約。',
 grocery:'阿秀說，縮攤能讓一週的固定費用變小，但貨種少了，收入也會少一些。她也願意收你一件設備。',
 market:'小岑願意先把到期日、實拿和要還多少全部寫清楚。「別因為這週有繳就以為洞補起來了。」',
 park:'孟叔把客人與攤主的兩張條件攤開。各自都有自己要保的錢。'
};
export function cycleStory(s,place){const e=cycleEpisode(s);return e.npc===place?e.lead+e.aside:narrate[place]||'今天這裡沒有新的安排，可去找方才帳本上提到的人。';}
