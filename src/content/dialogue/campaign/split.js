import {seenBuyer, metBuyer} from '../../../domain/risk-split-route.js';

export function splitScene(s,c) {
 const buyer=metBuyer(s), proof=seenBuyer(s);
 const copy=[
  ['兩份交貨單','小岑把「'+c.name+'」分成兩批。附近店家只肯先拿第一批；有人另外來訊要整批加單，卻沒給可核對的店名。你當初選分批，現在要把哪一筆當主力？'],
  ['客戶到底是誰',buyer?
   '阿秀指著附在加單上的名字：「這筆還不能算入帳。你可以到場核對收貨人和第一批簽收，也可以去搬貨領工錢，先不回他。」':
   '阿秀已把「'+c.name+'」的第一批留在櫃上。你可以親自過來拿簽收、收第一期；也可以先接搬貨班，第一期就要等交第二批再收。'],
  ['第二批要送去哪裡',buyer?
   ('前面收到的提醒是「'+c.twist+'」。'+(proof?(c.buyerReal?'對方店址和簽收人是真的，現在才知道這筆加單能收。':'你查到名片跟實際收貨人對不上。小岑說，把原本那批照約送完就好。'):'買家催你先付一筆處理費，但姓名和收貨地都還沒核實。小岑願意照原約收貨。')):
   ('「'+c.name+'」碰到「'+c.twist+'」。'+(s.extension?.firstNote?'你有第一批簽收，不必重做驗收。':'第一期還沒收；照約送完還能一併收回，但今天要補做驗收。'))],
  ['把兩張收據攤開',(s.extension?.result==='scam'?'加單費付出後，對方沒有到場，不能把那張承諾算收入。':s.extension?.result==='extra'?'第一批的簽收讓這筆加單順利交了；這次等傍晚清算原單與追加款。':'原單還在。美伶把兩張收據排好，讓你看出哪些已收、哪些今天傍晚才到。')+'「'+c.name+'」到此對帳。']
 ];
 return [[c.places[0],'grocery',c.places[2],'office'][c.act],...copy[c.act]];
}

export const exchanges = {
 'split-local': ['先照原約做，我準備兩批貨。'],
 'split-buyer': ['原本那單照做，我也想聽聽加單條件。', '原單留著。加單先別算收入，等你查到收貨人再說。'],
 'split-verify': ['我去核對收貨人，把簽收單帶回來。', '拿著簽收單，再看第一筆什麼時候到帳。'],
 'split-work': ['我先搬貨領工錢，原單晚點一起結。'],
 'split-deliver': ['原本第二批我照約送，不接加單。'],
 'split-extra': ['我願意先付費，把加單一起送。', '先看清這筆費用。對方如果不來，付出去的錢不能當成應收款。'],
 'split-reduce': ['我這次少送一些，可以嗎？'],
 'split-close': ['把兩批收到的錢對一次吧。'],
 'split-share-record': ['簽收紀錄我整理一份給你。'],
};
