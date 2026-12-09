import {formatMoney as money} from '../../../domain/money.js';
import {bakeryEligible, coopEligible} from '../../../domain/market-commitments.js';
import {DEPOSIT} from '../../../domain/market.js';

export function marketStory(s,at){
 if(s.week===1&&at==='bread')return s.shiftPlan?'宜君翻了翻班表：「下週下午給你留著，不能來就先跟我說。」':'宜君說：「下週下午缺一個人盤點，做完當場領錢。你願意先把那個時段留給我嗎？」';
 if(s.week===1&&at==='market')return '小岑把貨單攤開：「整批最賺，可是貨款得你先墊。你要全接、拆成兩批，還是來排白班？」';
 if(s.week===2&&at==='park'){
  if(s.choice==='deposit')return '孟叔看著你手上的收據：「這筆已經付了。入帳之前，先別用它算房租。」';
  if(s.choice==='small')return '你回覆只接受現場付款。孟叔說：「對方不來，就把貨帶回去。」';
  if(s.choice==='decline')return '你收起邀請。孟叔問：「明早房租的錢留好了嗎？」';
  return '孟叔把一張採購邀約交給你。紙上寫著：「今天傍晚前交 '+money(DEPOSIT)+' 保證金。第 3 週晚間交割，退押金，另付 '+money(9000)+'。過了時段就給下一攤。」';
 }
 if(s.week===2&&!s.offered)return '先到河畔公園找孟叔，他有一張新的貨單。';
 if(s.week===2&&at==='market')return s.afternoon
  ? '小岑翻了翻工時簿：「下午已經用掉，先把邀約處理好吧。」'
  : '小岑說：「要我從市場留存的窗口查邀約，還是請原客戶提前付款？下午只來得及做一件。」';
 if(s.week===2&&at==='bread'&&s.shiftPlan==='booked')return s.afternoon?'宜君看著班表：「你今天已經排了別的事。現在跟我改約，還來得及。」':'宜君把第一箱貨搬出來：「你有空照約來嗎？真撞期就先說，我們可以換到第 4 週。」';
 if(s.week===2&&at==='bread')return s.afternoon
  ? '宜君指向排班表：「你下午已經排滿。」'
  : '宜君還缺一個補貨的人：「現在幫完，今天就領工錢。不過你下午就沒空做別的了。」';
 if(s.week===3&&at==='home')return '林姨在門口等你：「傍晚才付的款，先別算進來。你手上的錢，夠繳房租嗎？」';
 if(s.week===4&&at==='park')return s.booth?'孟叔把合約收進抽屜：「攤位敲定了。要備車或預支貨款，現在去找阿秀還來得及。」':
  '孟叔指向入口第一個攤位：「這個位置，晴天最好賣。可是攤費只包位置，不包冰箱和搬運。把背面也看完再簽。」';
 if(s.week===4&&at==='bread'){
  if(s.booth==='steady')return '宜君把班表交給你：「這一季就跟我們做。下週結算不用到夜市，直接回麵包店。」';
  if(s.shiftPlan==='rescheduled')return '宜君把盤點簿翻到上次約好的那頁：「你照改期的時間來了。先把工作做完，錢今天給你。」';
  if(bakeryEligible(s))return '宜君把門拉開：「你之前有把盤點做完，我想留你下來。收入沒有橋頭大攤那麼高，但不用租攤或墊貨。」';
  if(s.shiftPlan==='missed')return '宜君收起班表：「那天空等了一個下午，固定班我已經排給別人。」';
  return '宜君正在整理本季的班表。';
 }
 if(s.week===4&&at==='grocery'&&!s.booth&&coopEligible(s))return '阿秀認出你簽過的驗貨單：「那一批貨你有跟著點。這回一起擺攤，車也跟我們共用。」';
 if(s.week===4&&at==='grocery'&&s.booth==='coop')return '阿秀把共用貨車號碼寫在你的手記上：「下週直接來這裡，我們一起結帳。」';
 if(s.week===4&&at==='grocery')return s.prep?'阿秀在帳上畫勾：「備貨只能選一次。你已經選好了。」':
  '阿秀放下紙箱：「我要嘛幫你訂有棚貨車，要嘛幫你跑一趟，找場地方預支。收攤前，你只能選一件。」';
 if(s.week===5&&at==='bread'&&s.booth==='steady')return '麵包店的燈先亮了。宜君說：「早上還是先結自己的貨款。今晚領班薪，不用等夜市的客人。」';
 if(s.week===5&&at==='grocery'&&s.booth==='coop')return '阿秀把聯合攤的帳攤開：「車隊已經到，不另外收搬運。早上的共攤支出結完，晚上再分款。」';
 if(s.week===5&&at==='park')return s.marketWeather==='rain'?'雨沿著河堤打進來。孟叔捲起一張濕掉的招牌：「沒有訂有棚車，現在搬貨更貴。你的帳還撐得住嗎？」':
  '河堤好不容易放晴。孟叔搬來一張結帳桌：「先結貨款跟設備費，今晚賣完，才是你的收入。」';
 if(s.week===5&&at==='market')return '小岑把短借條款轉過來：「今天拿到的不是本金全額。先算扣完費實拿多少，也別漏掉傍晚要還的錢。」';
 return '這裡沒有這週要處理的承諾。可以跟著地圖上的任務提示走。';
}

export const lifeEndings={
 premium:['橋頭有了你的招牌','你留在橋頭做獨立攤主。貨由你選、價由你開，天氣變了也得自己扛。孟叔把那張攤位牌翻過來，讓你親手寫名字。'],
 coop:['三個人的攤位','阿秀把出貨簿推過來，封面多了你的名字。你們把車、貨和風險一起分，不必每場雨都靠自己撐。'],
 steady:['宜君交給你的鑰匙','凌晨第一爐還沒出，宜君把備用鑰匙遞給你。她記得你那天怎麼守約，願意把下一季的班交給你。'],
 shared:['攤位旁留了半張桌','阿秀把桌子往旁邊挪了一點。你們先保持小規模，下一場再看要不要一起多進貨。'],
 helper:['小鎮還有下一班','你把攤位留給別人。今晚先領工錢、守住手上的現金，下次再決定要不要自己開攤。']
};
