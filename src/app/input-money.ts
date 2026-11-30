export function parseMoney(value:string):number {
 if(value.length>14||!/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(value))throw Error('請輸入非負金額，最多兩位小數');
 const [whole,fraction='']=value.split('.'),cents=BigInt(whole)*100n+BigInt(fraction.padEnd(2,'0'));
 if(cents>1000000000000n)throw Error('金額超過上限');
 return Number(cents);
}
