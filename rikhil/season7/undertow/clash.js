// Describe Tidal's opponents from their perspective. Several camera
// policies coincide under delay, so keep that condition separate.
import {read,save} from '../../season6/common.js'
import {interval} from '../stats.js'
import assert from 'node:assert/strict'
export function summarizeClash(raw){
 const {seed,n,limit,rows}=raw
 const names=[...new Set(rows.map(g=>g.enemy))]
 const modes=[...new Set(rows.map(g=>g.m))]
 const table={}
 for(const enemy of names){
   const group=rows.filter(q=>q.enemy===enemy)
   assert.equal(group.length,modes.length)
   const select=fn=>group.filter(z=>fn(z.m)).flatMap(z=>{
     assert.equal(z.rows.length,n*2)
     return z.rows.map(({seed,seat,condition,result})=>({seed,seat,condition,result:-result||0}))
   })
   const score=a=>[1,-1,0].map(k=>a.filter(q=>q.result===k).length)
   const full=select(k=>k!=='lag')
   table[enemy]={modes:modes.map(m=>score(select(k=>k===m))),full:score(full),ci:interval(full,null,4000,seed)}
   if(enemy==='Helm'){
     let matched=0
     for(const g of group)if(g.m!=='lag')for(let i=0;i<g.rows.length;i+=2){
       const [a,b]=g.rows.slice(i,i+2)
       assert.equal(a.seed,b.seed)
       assert.equal(a.seat,0)
       assert.equal(b.seat,1)
       if(a.result===-b.result&&a.ticks===b.ticks&&a.hp[0]===b.hp[1]&&a.hp[1]===b.hp[0])matched++
     }
     table[enemy].mirroredStarts=matched
   }
 }
 return {seed,n,limit,modes,table}
}
if(import.meta.main){
 const result=summarizeClash(read('runs/s7/clash-tidal.json'))
 save('runs/s7/undertow-clash.json',result)
 for(const [name,q] of Object.entries(result.table))
   console.log(name,q.full.join('/'),Math.round(100*q.ci.mean),Math.round(100*q.ci.lo),Math.round(100*q.ci.hi))
}
