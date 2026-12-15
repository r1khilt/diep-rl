import assert from 'node:assert/strict'
import {read} from '../../../season6/common.js'
import {interval} from '../../stats.js'
import {fit} from './fit.js'
import {select} from './index.js'
const load=k=>read('season7/argos/closing/'+k+'.json')
const train=load('train'),test=load('test')
assert.deepEqual(fit(train),load('model'))
for(const [rows,n,seed] of [[train,160,1798910000],[test,360,1798930000]]){
 assert.equal(rows.length,n)
 let ticks=0
 rows.forEach((r,i)=>{
   assert.equal(r.seat,i%2)
   assert.equal(r.seed,seed+(i>>1))
   assert.equal(r.out.length,rows===train?5:2)
   r.out.forEach(([result,t,a,b,m,arm],j)=>{
     ticks+=t
     assert.equal(result,+(a>0)-+(b>0))
     assert.ok(t>0&&t<=1500&&m>=0&&m<=t)
     assert.equal(arm,r.x&&j?(rows===train?j:select(r.x)):0)
     if(!arm)assert.deepEqual(r.out[0],r.out[j])
   })
 })
 console.log(rows.length,ticks)
}
for(const name of ['All',...new Set(test.map(r=>r.name))]){
 const rows=test.filter(r=>name==='All'||r.name===name)
 const games=j=>rows.map(({name:enemy,condition,seed,seat,out})=>({seed,seat,condition,enemy,result:out[j][0]}))
 console.log(name,rows.filter(r=>r.out[1][4]).length,[0,1].map(j=>[1,-1,0].map(v=>games(j).filter(q=>q.result===v).length)),interval(games(1),games(0),4000,1798999911))
}
import {existsSync} from 'node:fs'
if(existsSync(new URL('./cost.json',import.meta.url))){
 const times=load('cost')
 assert.equal(times.length,60)
 for(const k of [0,1]){
   const v=times.filter(t=>t.k===k).map(t=>t.us/t.n).sort((a,b)=>a-b)
   console.log(k,(v[14]+v[15])/2,times.filter(t=>t.k===k).reduce((s,t)=>s+t.n,0)/5)
 }
}
