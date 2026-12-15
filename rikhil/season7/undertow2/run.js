import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {interval} from '../stats.js'
import {path,training,held,schedule,play,vortex} from './game.js'
import {createUndertow} from './index.js'
const Vortex=null,Linear={aim:true,linear:true},Echo={aim:true},Tree={aim:true,tree:true}
const Recover={move:1},Joint={...Echo,move:1},Weave={...Echo,move:2}
const hard=['burst','storm','drift','sampled']
export function panel(id){
 if(id==='screen')return {roster:training,jobs:schedule(training,1795520000,1,hard),arms:{Vortex,Linear,Echo,Tree,Recover,Joint,Weave}}
 if(id==='confirm')return {roster:held,jobs:schedule(held,1795530000,3,['burst','storm','drift','sampled']),arms:{Vortex,Linear,Echo,Joint}}
 if(id==='unseen')return {roster:held,jobs:schedule(held,1795540000,3,['chop','cloud']),arms:{Vortex,Linear,Echo,Joint}}
 throw Error('Unknown Undertow study')
}
export function report(rows,key){
 const games=id=>rows.map(({job,out})=>({...job,result:out[id][0]}))
 const g=games(key),b=games('Vortex')
 const grid=[[0,0,0],[0,0,0],[0,0,0]],usage=[0,0,0,0]
 for(let j=0;j<g.length;j++){
   grid[1-b[j].result][1-g[j].result]++
   rows[j].out[key].slice(4).forEach((x,i)=>usage[i]+=x)
 }
 const count=v=>g.filter(q=>q.result===v).length
 const w=count(1),l=count(-1),d=count(0)
 return {w,l,d,score:(w+.5*d)/g.length,delta:interval(g,b,4000,1795995000),usage,grid}
}
export function check(id,data){
 const {roster,jobs,arms}=panel(id)
 assert.equal(data.hash,digest({roster,jobs,arms,vortex,net:read(path('network'))}))
 assert.deepEqual(data.rows.map(r=>r.job),jobs)
 for(const {out} of data.rows){
   assert.deepEqual(Object.keys(out),Object.keys(arms))
   for(const [r,t,x,y,h,k,a,m] of Object.values(out)){
     assert.equal(r,+(x>0)-+(y>0))
     assert.ok(t>0&&t<=1500&&h>=k&&h>=a&&h>=m)
   }
 }
 return Object.fromEntries(Object.keys(arms).map(k=>[k,report(data.rows,k)]))
}
export function run(id){
 const {roster,jobs,arms}=panel(id)
 const data={hash:digest({roster,jobs,arms,vortex,net:read(path('network'))}),rows:[]}
 const start=performance.now()
 for(const job of jobs){
   const out={}
   for(const [name,c] of Object.entries(arms)){
     const g=play(job,roster,c?(side,base)=>createUndertow(c,side,base):null)
     out[name]=[g.result,g.ticks,...g.hp,g.active??0,g.hidden??0,g.aimed??0,g.moved??0]
   }
   data.rows.push({job,out})
   if(data.rows.length%12===0){
     save(path(id),data)
     console.log(id,data.rows.length,Math.round((performance.now()-start)/1000),'seconds')
   }
 }
 save(path(id),data)
 console.log(JSON.stringify(check(id,data)))
}
if(import.meta.main)for(const id of process.argv.slice(2))run(id)
