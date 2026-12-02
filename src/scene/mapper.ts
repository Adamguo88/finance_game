import type {Snapshot} from '@/domain/model';
export function mapSnapshot(s:Snapshot){return {home:s.ownsHome?'自己的家':'租屋生活',work:s.employed?'工作中':'暫時休息',warning:s.gap,hasMortgage:Object.values(s.items.liabilities).some(x=>x.kind==='amortizing'&&x.active&&x.value>0&&x.securedAssetId!=null&&s.items.assets[x.securedAssetId]?.active&&s.items.assets[x.securedAssetId]?.kind==='property')};}
