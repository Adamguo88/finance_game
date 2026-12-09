import {bakeryHost} from '../../../domain/cycle-bakery.js';
import {scene} from './scene.js';

export function bakeryEpisode(s,a){
 const npc=bakeryHost(a,s.nextCheckpoint);
 const person=(title,lead,aside,thread)=>({...scene(npc,title,lead,aside),thread});
 if(s.nextCheckpoint){
  const prev=s.bakeryTerm;
  const settled=prev?.bonus>0;
  const before=s.log.some(x=>x.round===s.round-1&&x.label.includes('帶班獎金'));
  const paid=settled?(before?'帶班獎金已在最後一週入帳。':'這筆獎金此前已折價收款，不再領一次。'):
   prev?.track==='lead'?'這班沒承諾更多產量，沒拿帶班獎金，但固定班照走。':'你保留了固定班，沒有負擔這筆帶班承諾。';
  return person('區間結束：天亮前的第一爐','宜君把本期班表和你最初簽的交接單放在一起。'+paid,
   '「你可以在這裡收好帳本，也可以續接下一批。下一批會重新確認條件，不會把這一期的欠款抹掉。」',
   {...a,step:5,label:'本期已結薪'});
 }
 if(a.step===1)return person('一張寫著你名字的班表',
   '宜君替早餐團訂留了一爐麵包。她請你考慮帶新人：從備料到交貨，都要照同一張交接單走。',
   '「不接帶班，也可以留在固定班。接了，今天少一個接短班的時段，交完這批才會算獎金。」',
   {...a,label:'要不要接住這份責任？'});
 const lead=a.track==='lead';
 if(a.step===2)return person('阿秀看懂交接單上的記號',
   lead?'阿秀按著宜君交接單上的用量核麵粉。'+(a.kind==='oven'?'她發現同一張票上連續兩天寫著「爐溫不穩」。':'她收到早餐客戶要跟早班車走的通知，交貨時間可能被拉早。')
   :'你沒接帶班，阿秀按原票發出今天的固定班用量。備援材料由帶班的人決定。',
   lead?'「現在預留備援，真遇到這張單上的問題才不用臨時找。有工錢可先賺，但今天只能擇一。」':'「這一批不是你負責，就別自掏腰包買整套備援。」',
   {...a,label:lead?'風險先寫進同一張交接單。':'照原約固定值班。'});
 if(a.step===3){
  const snag=a.kind==='oven'?'阿哲量到舊爐溫度又掉下去。':'小岑確認早餐客戶改搭更早的班車，要求提前交接。';
  return person(a.kind==='oven'?'那座烤爐又降溫了':'早餐單改了班車',
   snag+(lead?(a.prepared?'你上一週預留的備援，今天剛好用得上。':'上一週沒留下備援，要現在付錢救急，或縮小這次出貨量。'):'你沒有接帶班，這個問題由當班主管處理，不會臨時變成你的個人欠款。'),
   lead?'「大單不必硬交。你可以換成小批出貨，少領獎金也算有把事情收完。」':'「知道班表為什麼改了就好，你的固定班薪照原約。」',
   {...a,label:a.prepared?'備援已派上用場。':lead?'救急或縮量，選擇都有效。':'風險不會轉到未承諾的人身上。'});
 }
 if(a.step===4)return person('把這一批交到客人手上',
   lead?(a.prepared||a.resolved?'宜君看過備援或救急收據，原本的交貨量守得住。':'你還是可以縮量交貨；先跟客人說清楚比硬接超過能力的量好。')
    :'你照約做固定班，同事把帶班那份交件單拿去點收。',
   lead?'「確認交件後，帶班獎金下週傍晚入帳，不是今天能花的錢。」':'「固定薪按班表走，沒有簽帶班，就不會多一筆獎金或賠款。」',
   {...a,label:lead?'確認交件才能排入獎金。':'穩住固定收入也是完整的一條路。'});
 const receivable=s.invoices.some(i=>i.kind==='bakery'&&i.arcKey===a.key);
 return person('對完薪資，收起這張班表',
  a.bonus?(receivable?'這批餐包已交。帶班獎金列在今晚，早上的帳還是先付。':'這筆帶班獎金此前已折價領過，今晚不會再重複入帳。'):
   '這期只有照班表的固定薪。沒確認交件的帶班不會偷偷算進薪資。',
  '「今天先對這一張薪資單。結完就可以停，或再接下一批，不用跳去不相干的攤位。」',
  {...a,label:'同一筆交接走完了。'});
}
