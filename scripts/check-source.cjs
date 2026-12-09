'use strict';
const {readdirSync}=require('node:fs');
const {resolve}=require('node:path');
const {spawnSync}=require('node:child_process');

const root=resolve(__dirname,'..');
for(const dir of ['src','qa']){
 for(const file of readdirSync(resolve(root,dir)).filter(file=>/\.[cm]?js$/.test(file)).sort()){
  const r=spawnSync(process.execPath,['--check',resolve(root,dir,file)],{stdio:'inherit'});
  if(r.error)throw r.error;
  if(r.status!==0)process.exit(r.status??1);
 }
}
console.log('原始碼及驗收腳本語法檢查通過。');
