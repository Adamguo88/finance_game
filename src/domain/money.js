// Presentation only: the whole game uses one currency, so omit its prefix.
export const formatMoney=value=>(value<0?'−':'')+Math.abs(value).toLocaleString('zh-TW');
