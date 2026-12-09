const assert=require('node:assert/strict');
const {formatMoney}=require('../src/domain/money.js');
const Risk=require('../src/domain/risk.js').default;
assert.deepEqual([18000,-4200,0,1000000].map(formatMoney),['18,000','−4,200','0','1,000,000']);
assert.equal(Risk.money(58),'58,000');
assert.equal(Risk.money(-4.2),'−4,200');
